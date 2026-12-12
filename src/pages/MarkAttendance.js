import React, { useRef, useState, useEffect, useCallback } from 'react';
import * as faceapi from 'face-api.js';
import { loadFaceModels, buildFaceMatcher } from '../utils/faceLoader';
import api from '../utils/api';

const MarkAttendance = () => {
  const videoRef = useRef();
  const canvasRef = useRef();
  const matcherRef = useRef(null);
  const [modelsReady, setModelsReady] = useState(false);
  const [status, setStatus] = useState('Loading models...');
  const [lastMarked, setLastMarked] = useState(null);
  const [recentLog, setRecentLog] = useState([]);
  const intervalRef = useRef(null);
  const recentlyMarkedRef = useRef(new Set()); // avoid spamming marks for same student in this session

  const startCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
    if (videoRef.current) videoRef.current.srcObject = stream;
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject;
    if (stream) stream.getTracks().forEach((t) => t.stop());
  };

  const init = useCallback(async () => {
    await loadFaceModels();
    setModelsReady(true);

    const { data: students } = await api.get('/students/descriptors');
    if (students.length === 0) {
      setStatus('No registered students found. Please register students first.');
      return;
    }
    matcherRef.current = buildFaceMatcher(students, 0.5);
    setStatus('Ready. Detecting faces...');
    await startCamera();

    intervalRef.current = setInterval(detectAndMark, 1500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    init();
    return () => {
      stopCamera();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const detectAndMark = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || video.readyState !== 4 || !matcherRef.current) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptors();

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    faceapi.matchDimensions(canvas, { width: canvas.width, height: canvas.height });

    for (const detection of detections) {
      const match = matcherRef.current.findBestMatch(detection.descriptor);
      const box = detection.detection.box;

      new faceapi.draw.DrawBox(box, { label: match.toString() }).draw(canvas);

      if (match.label !== 'unknown' && !recentlyMarkedRef.current.has(match.label)) {
        recentlyMarkedRef.current.add(match.label);
        markAttendance(match.label);
      }
    }
  };

  const markAttendance = async (studentId) => {
    try {
      const { data } = await api.post('/attendance/mark', { studentId });
      setLastMarked(data.message);
      setRecentLog((prev) => [{ message: data.message, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 10));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="page-container">
      <h2>✅ Mark Attendance (Live Face Recognition)</h2>
      <p className="status-text">{status}</p>
      {lastMarked && <p className="success-text">{lastMarked}</p>}

      <div className="camera-wrapper">
        <video ref={videoRef} autoPlay muted playsInline width="480" height="360" />
        <canvas ref={canvasRef} className="overlay-canvas" width="480" height="360" />
      </div>

      <h3>Recent Recognitions</h3>
      <ul className="recent-log">
        {recentLog.map((log, i) => (
          <li key={i}>{log.time} — {log.message}</li>
        ))}
      </ul>

      {!modelsReady && <p>Loading face-api.js models, please wait...</p>}
    </div>
  );
};

export default MarkAttendance;
