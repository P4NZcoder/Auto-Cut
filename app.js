// State Management
const state = {
    clips: [],
    timeline: [],
    subtitles: [],
    currentClip: null,
    isPlaying: false,
    currentTime: 0,
    totalDuration: 0,
    selectedAPI: 'openai',
    apiKeys: {},
    settings: {
        silenceThreshold: -35,
        silenceDuration: 0.8,
        padding: 0.2,
        language: 'th',
        customVocab: '',
        autoDetectSpeaker: true,
        detectFillerWords: true,
        subtitleStyle: 'classic',
        subtitleSize: 'medium',
        subtitlePosition: 'bottom'
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initDragAndDrop();
    loadSavedConfig();
    generateRuler();
    renderClipsList();
});

// ==================== FILE HANDLING ====================

function initDragAndDrop() {
    const uploadZone = document.getElementById('uploadZone');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => uploadZone.classList.remove('dragover'), false);
    });

    uploadZone.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDrop(e) {
    handleFiles(e.dataTransfer.files);
}

function handleFileUpload(event) {
    handleFiles(event.target.files);
}

function handleFiles(files) {
    [...files].forEach(file => {
        if (file.type.startsWith('video/')) {
            addClip(file);
        } else {
            showToast('รองรับเฉพาะไฟล์วิดีโอ', 'error');
        }
    });
}

function addClip(file) {
    const clip = {
        id: Date.now() + Math.random(),
        name: file.name,
        file: file,
        url: URL.createObjectURL(file),
        duration: 0,
        status: 'processing'
    };

    state.clips.push(clip);
    renderClipsList();

    const video = document.createElement('video');
    video.src = clip.url;
    video.onloadedmetadata = () => {
        clip.duration = video.duration;
        clip.status = 'ready';
        renderClipsList();
        updateProcessButton();
        
        if (state.clips.length === 1) {
            selectClip(clip.id);
        }
    };
    video.onerror = () => {
        clip.status = 'error';
        renderClipsList();
        showToast('ไม่สามารถโหลดวิดีโอได้', 'error');
    };
}

// ==================== CLIPS LIST ====================

function renderClipsList() {
    const container = document.getElementById('clipsList');
    
    if (state.clips.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <polygon points="23 7 16 12 23 17 23 7"/>
                    <rect x="1" y="5" width="15" height="14" rx="2"/>
                </svg>
                <div class="empty-state-title">ยังไม่มีคลิป</div>
                <div class="empty-state-desc">วางไฟล์วิดีโอที่นี่</div>
            </div>
        `;
        return;
    }

    container.innerHTML = state.clips.map(clip => `
        <div class="clip-item ${state.currentClip?.id === clip.id ? 'selected' : ''}" 
             draggable="true"
             onclick="selectClip('${clip.id}')"
             ondragstart="onDragStart(event, '${clip.id}')"
             ondragend="onDragEnd(event)">
            <div class="clip-thumbnail">
                <video src="${clip.url}" muted></video>
            </div>
            <div class="clip-info">
                <div class="clip-name">${clip.name}</div>
                <div class="clip-duration">${formatTime(clip.duration)}</div>
            </div>
            <div class="clip-status ${clip.status}"></div>
        </div>
    `).join('');
}

function selectClip(id) {
    state.currentClip = state.clips.find(c => c.id == id);
    renderClipsList();
    loadVideoPreview();
}

function onDragStart(e, id) {
    e.target.classList.add('dragging');
    e.dataTransfer.setData('text/plain', id);
}

function onDragEnd(e) {
    e.target.classList.remove('dragging');
}

// ==================== VIDEO PREVIEW ====================

function loadVideoPreview() {
    if (!state.currentClip) return;

    const video = document.getElementById('previewVideo');
    const placeholder = document.getElementById('previewPlaceholder');
    const controls = document.getElementById('previewControls');

    video.src = state.currentClip.url;
    video.style.display = 'block';
    placeholder.style.display = 'none';
    controls.style.display = 'block';

    video.onloadedmetadata = () => {
        document.getElementById('totalTime').textContent = formatTime(video.duration);
        state.totalDuration = video.duration;
        addToTimeline(state.currentClip);
    };

    video.ontimeupdate = () => {
        updateProgress();
        updateSubtitleOverlay();
    };
}

function togglePlay() {
    const video = document.getElementById('previewVideo');
    const btn = document.getElementById('playBtn');

    if (state.isPlaying) {
        video.pause();
        btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
    } else {
        video.play();
        btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
    }
    state.isPlaying = !state.isPlaying;
}

function skipBackward() {
    const video = document.getElementById('previewVideo');
    video.currentTime = Math.max(0, video.currentTime - 5);
}

function skipForward() {
    const video = document.getElementById('previewVideo');
    video.currentTime = Math.min(video.duration, video.currentTime + 5);
}

function seekVideo(event) {
    const video = document.getElementById('previewVideo');
    const bar = document.getElementById('progressBar');
    const rect = bar.getBoundingClientRect();
    const percent = (event.clientX - rect.left) / rect.width;
    video.currentTime = percent * video.duration;
}

function updateProgress() {
    const video = document.getElementById('previewVideo');
    const fill = document.getElementById('progressFill');
    const current = document.getElementById('currentTime');
    const playhead = document.getElementById('playhead');

    const percent = (video.currentTime / video.duration) * 100;
    fill.style.width = `${percent}%`;
    current.textContent = formatTime(video.currentTime);

    const zoom = document.getElementById('zoomSlider').value;
    const pixelsPerSecond = 20 * zoom;
    playhead.style.left = `${60 + video.currentTime * pixelsPerSecond}px`;
}

// ==================== TIMELINE ====================

function addToTimeline(clip) {
    const existingIndex = state.timeline.findIndex(t => t.clipId === clip.id);
    if (existingIndex === -1) {
        state.timeline.push({
            clipId: clip.id,
            name: clip.name,
            duration: clip.duration,
            start: 0,
            end: clip.duration
        });
    }
    renderTimeline();
}

function renderTimeline() {
    const container = document.getElementById('videoTrack');
    const zoom = document.getElementById('zoomSlider').value;
    const pixelsPerSecond = 20 * zoom;

    container.innerHTML = state.timeline.map(item => {
        const width = item.duration * pixelsPerSecond;
        return `
            <div class="timeline-clip" style="width: ${width}px" onclick="selectTimelineClip('${item.clipId}')">
                <div class="timeline-clip-inner">
                    <div class="timeline-clip-name">${item.name}</div>
                    <div class="timeline-clip-duration">${formatTime(item.duration)}</div>
                </div>
            </div>
        `;
    }).join('');
}

function generateRuler() {
    const container = document.getElementById('rulerMarks');
    let html = '';
    for (let i = 0; i <= 60; i += 5) {
        html += `<div class="ruler-mark">${formatTime(i)}</div>`;
    }
    container.innerHTML = html;
}

// ==================== SUBTITLES ====================

function renderSubtitleList() {
    const container = document.getElementById('subtitleList');
    
    if (state.subtitles.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="2" y="3" width="20" height="18" rx="2"/>
                    <line x1="6" y1="15" x2="18" y2="15"/>
                </svg>
                <div class="empty-state-title">ยังไม่มีซับไตเติล</div>
                <div class="empty-state-desc">ซับจะแสดงหลังประมวลผล AI</div>
            </div>
        `;
        return;
    }

    container.innerHTML = state.subtitles.map(sub => `
        <div class="subtitle-item" data-id="${sub.id}">
            <div class="subtitle-time">${formatTime(sub.start)} → ${formatTime(sub.end)}</div>
            <div class="subtitle-content">
                <input type="text" value="${sub.text}" onchange="updateSubtitle(${sub.id}, this.value)">
            </div>
            <div class="subtitle-actions">
                <button class="subtitle-action-btn" onclick="goToSubtitle(${sub.start})">ไป</button>
                <button class="subtitle-action-btn" onclick="splitSubtitle(${sub.id})">แยก</button>
                <button class="subtitle-action-btn" onclick="deleteSubtitle(${sub.id})">ลบ</button>
            </div>
        </div>
    `).join('');
}

function renderSubtitleTrack() {
    const container = document.getElementById('subtitleTrack');
    const zoom = document.getElementById('zoomSlider').value;
    const pixelsPerSecond = 20 * zoom;

    container.innerHTML = state.subtitles.map(sub => {
        const left = sub.start * pixelsPerSecond;
        const width = (sub.end - sub.start) * pixelsPerSecond;
        return `
            <div class="timeline-clip" style="width: ${width}px; margin-left: ${left}px; background: #3b82f6;">
                <div class="timeline-clip-inner">
                    <div class="timeline-clip-name" style="color: white; font-size: 10px;">${sub.text.substring(0, 15)}...</div>
                </div>
            </div>
        `;
    }).join('');
}

function updateSubtitle(id, text) {
    const sub = state.subtitles.find(s => s.id === id);
    if (sub) sub.text = text;
}

function goToSubtitle(time) {
    const video = document.getElementById('previewVideo');
    video.currentTime = time;
}

function deleteSubtitle(id) {
    state.subtitles = state.subtitles.filter(s => s.id !== id);
    renderSubtitleList();
    renderSubtitleTrack();
}

function splitSubtitle(id) {
    showToast('แยกซับไตเติล', 'info');
}

function updateSubtitleOverlay() {
    const video = document.getElementById('previewVideo');
    const overlay = document.getElementById('subtitleOverlay');
    const textEl = document.getElementById('subtitleText');
    
    const currentSub = state.subtitles.find(s => 
        video.currentTime >= s.start && video.currentTime <= s.end
    );

    if (currentSub) {
        overlay.style.display = 'block';
        textEl.textContent = currentSub.text;
    } else {
        overlay.style.display = 'none';
    }
}

// ==================== SETTINGS ====================

function updateSilenceValue() {
    const value = document.getElementById('silenceThreshold').value;
    document.getElementById('silenceThresholdValue').textContent = `${value} dB`;
    state.settings.silenceThreshold = parseInt(value);
}

function updateDurationValue() {
    const value = document.getElementById('silenceDuration').value;
    document.getElementById('silenceDurationValue').textContent = `${value}s`;
    state.settings.silenceDuration = parseFloat(value);
}

function updatePaddingValue() {
    const value = document.getElementById('paddingDuration').value;
    document.getElementById('paddingValue').textContent = `${value}s`;
    state.settings.padding = parseFloat(value);
}

function togglePanel(header) {
    header.parentElement.classList.toggle('collapsed');
}

// ==================== API CONFIGURATION ====================

function openAPIModal() {
    document.getElementById('apiModal').classList.add('active');
}

function closeAPIModal() {
    document.getElementById('apiModal').classList.remove('active');
}

function selectAPI(element, api) {
    document.querySelectorAll('.api-option').forEach(el => el.classList.remove('selected'));
    element.classList.add('selected');
    state.selectedAPI = api;
}

function saveAPIConfig() {
    const keys = {
        openai: document.getElementById('openaiKey').value,
        google: document.getElementById('googleKey').value,
        elevenlabs: document.getElementById('elevenlabsKey').value,
        gladia: document.getElementById('gladiaKey').value
    };

    state.apiKeys = keys;
    localStorage.setItem('videoEditorAPIKeys', JSON.stringify(keys));
    localStorage.setItem('videoEditorSelectedAPI', state.selectedAPI);
    
    closeAPIModal();
    showToast('บันทึก API Key เรียบร้อย', 'success');
    updateProcessButton();
}

function loadSavedConfig() {
    const savedKeys = localStorage.getItem('videoEditorAPIKeys');
    const savedAPI = localStorage.getItem('videoEditorSelectedAPI');

    if (savedKeys) {
        state.apiKeys = JSON.parse(savedKeys);
        document.getElementById('openaiKey').value = state.apiKeys.openai || '';
        document.getElementById('googleKey').value = state.apiKeys.google || '';
        document.getElementById('elevenlabsKey').value = state.apiKeys.elevenlabs || '';
        document.getElementById('gladiaKey').value = state.apiKeys.gladia || '';
    }

    if (savedAPI) {
        state.selectedAPI = savedAPI;
    }
}

function updateProcessButton() {
    const btn = document.getElementById('processBtn');
    const hasClips = state.clips.some(c => c.status === 'ready');
    const hasAPI = state.apiKeys[state.selectedAPI];
    btn.disabled = !hasClips || !hasAPI;
}

// ==================== AI PROCESSING ====================

async function startAIProcess() {
    const statusEl = document.getElementById('aiStatus');
    const progressBar = document.getElementById('aiProgressBar');
    const indicator = document.getElementById('aiIndicator');
    const statusText = document.getElementById('aiStatusText');
    
    statusEl.style.display = 'block';
    document.getElementById('processBtn').disabled = true;

    const tasks = ['task1', 'task2', 'task3', 'task4'];
    const taskNames = [
        'ถอดเสียง (Speech-to-Text)',
        'ตรวจจับความเงียบ',
        'ตัดจังหวะผิด/พูดติด',
        'สร้างซับไตเติล'
    ];
    
    for (let i = 0; i < tasks.length; i++) {
        const task = document.getElementById(tasks[i]);
        task.classList.remove('completed');
        task.classList.add('active');
        task.innerHTML = `<span class="task-icon">⟳</span> ${taskNames[i]}`;
        
        await simulateTask(i);
        
        task.classList.remove('active');
        task.classList.add('completed');
        task.innerHTML = `<span class="task-icon">✓</span> ${taskNames[i]}`;
        
        progressBar.style.width = `${((i + 1) / tasks.length) * 100}%`;
    }

    indicator.classList.remove('processing');
    statusText.textContent = 'ประมวลผลเสร็จสิ้น!';
    
    generateSampleSubtitles();
    showToast('AI ประมวลผลเสร็จแล้ว!', 'success');
    document.getElementById('processBtn').disabled = false;
}

function simulateTask(taskIndex) {
    return new Promise(resolve => {
        const durations = [3000, 2000, 2500, 2000];
        setTimeout(resolve, durations[taskIndex]);
    });
}

function generateSampleSubtitles() {
    state.subtitles = [
        { id: 1, start: 0.5, end: 3.2, text: 'สวัสดีครับ วันนี้เรามาพูดคุยกัน' },
        { id: 2, start: 3.5, end: 6.8, text: 'เรื่องที่น่าสนใจมากครับ' },
        { id: 3, start: 7.2, end: 10.5, text: 'หลายคนอาจจะยังไม่รู้' },
        { id: 4, start: 11.0, end: 14.3, text: 'แต่มันเป็นเรื่องสำคัญมาก' },
        { id: 5, start: 15.0, end: 18.2, text: 'เรามาดูกันเลยครับ' }
    ];
    renderSubtitleList();
    renderSubtitleTrack();
}

// ==================== TIMELINE TOOLS ====================

function cutAtPlayhead() {
    showToast('ตัดคลิปที่ตำแหน่งปัจจุบัน', 'info');
}

function deleteSelected() {
    showToast('ลบคลิปที่เลือก', 'info');
}

function undo() {
    showToast('Undo', 'info');
}

function redo() {
    showToast('Redo', 'info');
}

// ==================== EXPORT/SAVE ====================

function exportProject() {
    showToast('กำลังเตรียมไฟล์ส่งออก...', 'info');
}

function saveProject() {
    localStorage.setItem('videoEditorProject', JSON.stringify({
        timeline: state.timeline,
        subtitles: state.subtitles,
        settings: state.settings
    }));
    showToast('บันทึกโปรเจกต์เรียบร้อย', 'success');
}

// ==================== UTILITIES ====================

function formatTime(seconds) {
    if (isNaN(seconds)) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
        error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        warning: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    toast.innerHTML = `${icons[type]}<span class="toast-message">${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Zoom handler
document.getElementById('zoomSlider')?.addEventListener('input', () => {
    renderTimeline();
    renderSubtitleTrack();
});
