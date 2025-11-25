from flask import Flask, request, render_template, jsonify, send_file
import speech_recognition as sr
import os
from pydub import AudioSegment
from gtts import gTTS
from io import BytesIO
from googletrans import Translator

app = Flask(__name__)

translator = Translator()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/process_audio', methods=['POST'])
def process_audio():
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400

    file = request.files['audio']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    filepath = 'temp_audio.webm'
    file.save(filepath)

    try:
        # Convert webm to wav using pydub
        sound = AudioSegment.from_file(filepath)
        wav_path = "converted.wav"
        sound.export(wav_path, format="wav")

        # Recognize Tamil speech
        recognizer = sr.Recognizer()
        with sr.AudioFile(wav_path) as source:
            audio_data = recognizer.record(source)
            tamil_text = recognizer.recognize_google(audio_data, language="ta-IN")  # Tamil input

        # Translate Tamil text to English
        translated = translator.translate(tamil_text, src='ta', dest='en')
        english_text = translated.text

        # Use gTTS to create English speech audio in-memory
        tts = gTTS(text=english_text, lang='en')
        mp3_fp = BytesIO()
        tts.write_to_fp(mp3_fp)
        mp3_fp.seek(0)

        # Save mp3 to a temporary file to serve
        audio_output_path = "static/english_audio.mp3"
        with open(audio_output_path, "wb") as f:
            f.write(mp3_fp.read())

        return jsonify({
            'tamil_text': tamil_text,
            'english_text': english_text,
            'audio_url': '/' + audio_output_path
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        # Clean up temp files
        if os.path.exists(filepath):
            os.remove(filepath)
        if os.path.exists(wav_path):
            os.remove(wav_path)

if __name__ == '__main__':
    app.run(debug=True)
