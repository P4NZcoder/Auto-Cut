# ตัดต่อ AI - Thai Video Editor

แอปตัดต่อวิดีโออัจฉริยะสำหรับภาษาไทย/อีสาน พร้อม AI ช่วยตัดจังหวะเงียบ ถอดเสียง และใส่ซับไตเติลอัตโนมัติ

## ✨ ฟีเจอร์หลัก

- 🎬 **Auto Cut Silence** - ตัดจังหวะเงียบ/พูดผิด อัตโนมัติ
- 🗣️ **Thai Speech-to-Text** - ถอดเสียงภาษาไทย/อีสาน/สำเนียงท้องถิ่น
- 📝 **Auto Subtitle** - สร้างซับไตเติลพร้อม Timestamp
- ✏️ **Inline Edit** - แก้ไขซับ/ตัดคลิปได้ทันทีใน Timeline
- 👥 **Speaker Diarization** - แยกผู้พูดอัตโนมัติ
- 🎯 **Filler Word Detection** - ตรวจจับคำฟุ่มเฟือย (อ่า, เอ่อ, แบบว่า)

---

## 🔑 API Keys ที่ต้องการ

เลือกใช้ได้ 1 ตัวจาก 4 ตัวเลือก:

### 1. OpenAI Whisper (แนะนำ) ⭐
| รายละเอียด | ค่า |
|------------|-----|
| **ราคา** | $0.006/นาที |
| **ความแม่นยำ** | สูงมาก |
| **ภาษา** | Thai, Isan, English |
| **ลงทะเบียน** | https://platform.openai.com/api-keys |

```javascript
// Model Options
"whisper-1"           // Standard
"gpt-4o-transcribe"   // Higher quality with diarization
```

### 2. Google Cloud Speech-to-Text
| รายละเอียด | ค่า |
|------------|-----|
| **ราคา** | $0.006/15 วินาที |
| **ความแม่นยำ** | สูง |
| **ภาษา** | Thai + สำเนียง |
| **ลงทะเบียน** | https://console.cloud.google.com |

```javascript
// Model: Chirp 3
// Features: Real-time streaming, Multi-dialect
```

### 3. ElevenLabs Scribe
| รายละเอียด | ค่า |
|------------|-----|
| **ราคา** | $0.01/นาที |
| **ความแม่นยำ** | สูงมาก |
| **ภาษา** | Thai, Isan (เฉพาะ) |
| **ลงทะเบียน** | https://elevenlabs.io/app/settings/api-keys |

```javascript
// Features
- Character-level timestamps
- Speaker diarization  
- Audio-event tagging (เสียงหัวเราะ, เพลง, etc.)
```

### 4. Gladia
| รายละเอียด | ค่า |
|------------|-----|
| **ราคา** | $0.00612/นาที |
| **ความแม่นยำ** | ดี |
| **ภาษา** | 100+ ภาษา |
| **ลงทะเบียน** | https://app.gladia.io/account/api-keys |

```javascript
// Features
- Custom vocabulary
- Sentiment analysis
- Named Entity Recognition
```

---

## 🚀 วิธีใช้งาน

### 1. เปิดใช้งาน
```bash
# เปิดไฟล์ index.html ในเบราว์เซอร์โดยตรง
open index.html

# หรือใช้ Live Server
npx serve .
# แล้วเปิด http://localhost:3000
```

### 2. ตั้งค่า API Key
1. คลิก **"ตั้งค่า API"** ที่มุมขวาบน
2. เลือก API provider ที่ต้องการ
3. ใส่ API Key แล้วกด **"บันทึก"**

### 3. อัปโหลดวิดีโอ
- ลากไฟล์วิดีโอมาวางในกล่อง Upload
- รองรับ: MP4, MOV, AVI, MKV
- สามารถอัปโหลดหลายคลิปพร้อมกัน

### 4. ปรับการตั้งค่า

| ตั้งค่า | คำอธิบาย | ค่าแนะนำ |
|--------|----------|----------|
| ค่าความเงียบ (dB) | ระดับเสียงที่ถือว่าเงียบ | -35 dB |
| ระยะเวลาเงียบขั้นต่ำ | กี่วินาทีถึงจะตัด | 0.8s |
| Padding | เว้นระยะก่อน/หลังตัด | 0.2s |

### 5. ประมวลผล AI
คลิก **"เริ่มประมวลผล AI"** ระบบจะ:
1. ✅ ถอดเสียง (Speech-to-Text)
2. ✅ ตรวจจับความเงียบ
3. ✅ ตัดจังหวะผิด/พูดติด
4. ✅ สร้างซับไตเติล

### 6. แก้ไขและส่งออก
- **Timeline**: ลาก/ตัด/ลบคลิปได้
- **ซับไตเติล**: คลิกแก้ไขข้อความได้ทันที
- **Export**: ส่งออกวิดีโอ + SRT

---

## 🛠️ Tech Stack

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Video Processing**: FFmpeg (สำหรับ Backend)
- **Speech Recognition**: OpenAI / Google / ElevenLabs / Gladia
- **Fonts**: IBM Plex Sans Thai, Space Mono

## 📁 โครงสร้างไฟล์

```
ai-video-editor/
├── index.html      # หน้าหลัก
├── styles.css      # สไตล์ทั้งหมด
├── app.js          # Application logic
└── README.md       # คู่มือ
```

---

## 🔧 Backend Integration Guide

สำหรับการใช้งานจริง ต้องเพิ่ม Backend:

### 1. Silence Detection (FFmpeg)
```bash
# ตรวจจับช่วงเงียบ
ffmpeg -i input.mp4 -af "silencedetect=n=-35dB:d=0.8" -f null - 2>&1

# ตัดช่วงเงียบออก (ใช้ select filter)
ffmpeg -i input.mp4 \
  -vf "select='not(between(t,5.7,11.0))',setpts=N/FRAME_RATE/TB" \
  -af "aselect='not(between(t,5.7,11.0))',asetpts=N/SR/TB" \
  output.mp4
```

### 2. Speech-to-Text (Python)
```python
import openai

def transcribe_thai(audio_path):
    with open(audio_path, "rb") as f:
        result = openai.audio.transcriptions.create(
            model="whisper-1",
            file=f,
            language="th",
            response_format="verbose_json",
            timestamp_granularities=["word", "segment"]
        )
    return result

# Result includes:
# - text: "สวัสดีครับ..."
# - segments: [{start: 0.0, end: 2.5, text: "..."}]
# - words: [{word: "สวัสดี", start: 0.0, end: 0.5}]
```

### 3. Export with Subtitles
```bash
# Burn subtitles into video
ffmpeg -i input.mp4 \
  -vf "subtitles=subs.srt:force_style='FontName=IBM Plex Sans Thai,FontSize=24'" \
  output.mp4
```

---

## 🎨 Design System

| Element | Value |
|---------|-------|
| Background | `#0a0a0b` |
| Surface | `#111113` |
| Border | `#27272a` |
| Accent | `#22c55e` |
| Text | `#fafafa` |
| Font | IBM Plex Sans Thai |

**ไม่ใช้ Gradient** - ใช้สีทึบเรียบๆ แบบ Modern Minimal

---

## 📋 Roadmap

- [x] UI/UX Design (Dark Theme)
- [x] Video Upload & Preview
- [x] Timeline Editor
- [x] Subtitle Editor
- [x] API Configuration Modal
- [x] Settings Panel
- [ ] Backend API Integration
- [ ] Real FFmpeg Processing
- [ ] Video Export
- [ ] Batch Processing
- [ ] Cloud Storage

---

## 📄 License

MIT License

## 🤝 Contributing

Pull requests are welcome!
