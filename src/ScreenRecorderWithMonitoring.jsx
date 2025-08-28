import React, { useEffect, useRef, useState } from 'react';

const ScreenRecorderWithMonitoring = () => {
  const [recording, setRecording] = useState(false);
  const [monitoringActive, setMonitoringActive] = useState(false); // 🚨 NEW FLAG
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const startScreenRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'screen-recording.webm';
        a.click();
      };

      mediaRecorder.start();
      setRecording(true);

      // ✅ Delay monitoring until screen is actually recording
      setTimeout(() => {
        setMonitoringActive(true);
      }, 3000); // wait 3 seconds before activating monitoring

      // If user stops sharing manually
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        terminateExam("You stopped screen sharing.");
      });

    } catch (err) {
      alert("Screen recording permission denied.");
      console.error("Error starting screen recording:", err);
    }
  };

  const terminateExam = (reason) => {
    alert(`Exam terminated due to: ${reason}`);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    window.location.href = "/terminated";
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (monitoringActive && document.hidden) {
        terminateExam("You switched tabs or minimized the window.");
      }
    };

    const handleBlur = () => {
      if (monitoringActive) {
        terminateExam("You left the exam window.");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [monitoringActive]); // ✅ depends on flag

  return (
    <div style={{ textAlign: 'center', marginTop: '40px' }}>
      {!recording ? (
        <button onClick={startScreenRecording} style={buttonStyle}>
          🎥 Start Full Screen Recording
        </button>
      ) : (
        <p style={{ color: 'green', fontWeight: 'bold' }}>
          ✅ Screen recording is active. Do not switch tabs or minimize!
        </p>
      )}
    </div>
  );
};

const buttonStyle = {
  padding: "12px 25px",
  fontSize: "16px",
  backgroundColor: "#007bff",
  color: "#fff",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer"
};

export default ScreenRecorderWithMonitoring;
