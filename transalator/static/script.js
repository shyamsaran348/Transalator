let mediaRecorder;
let audioChunks = [];

const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const result = document.getElementById("result");

startBtn.addEventListener("click", async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Your browser does not support audio recording.");
        return;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);

        mediaRecorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
        };

        mediaRecorder.onstart = () => {
            console.log("Recording started");
            startBtn.disabled = true;
            stopBtn.disabled = false;
            result.textContent = "Recording...";
        };

        mediaRecorder.onstop = async () => {
            console.log("Recording stopped");
            const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
            audioChunks = [];  // Clear for next recording

            const formData = new FormData();
            formData.append("audio", audioBlob, "audio.webm");

            try {
                const response = await fetch("/process_audio", {
                    method: "POST",
                    body: formData
                });

                const data = await response.json();

                if (data.error) {
                    result.textContent = "Error: " + data.error;
                } else {
                    // Display Tamil and English texts
                    result.innerHTML = `<b>Tamil Text:</b> ${data.tamil_text} <br> <b>English Translation:</b> ${data.english_text} <br>`;

                    // Add audio player for English speech
                    const audioPlayer = document.createElement("audio");
                    audioPlayer.controls = true;
                    audioPlayer.src = data.audio_url;
                    audioPlayer.autoplay = true;
                    result.appendChild(audioPlayer);
                }
            } catch (error) {
                result.textContent = "Error: " + error.message;
            }

            startBtn.disabled = false;
            stopBtn.disabled = true;
        };

        mediaRecorder.start();
    } catch (err) {
        console.error("Error accessing microphone:", err);
        alert("Could not access the microphone. Please allow permission.");
    }
});

stopBtn.addEventListener("click", () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
        result.textContent = "Processing...";
    }
});
