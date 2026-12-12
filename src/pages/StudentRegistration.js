import React, { useRef, useState, useEffect } from 'react';
import { loadFaceModels, getFaceDescriptor } from '../utils/faceLoader';
import api from '../utils/api';

const StudentRegistration = () => {
  const videoRef = useRef();
  const canvasRef = useRef();
  const [modelsReady, setModelsReady] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [form, setForm] = useState({ name: '', rollNo: '', className: '', email: '', phone: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      await loadFaceModels();
      setModelsReady(true);
      startCamera();
    };
    init();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      setError('Camera access denied. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject;
    if (stream) stream.getTracks().forEach((t) => t.stop());
  };

  const handleCapture = async () => {
    setError('');
    setMessage('');
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

    const descriptor = await getFaceDescriptor(video);
    if (!descriptor) {
      setError('No face detected. Please face the camera clearly and try again.');
      return;
    }
    setFaceDescriptor(descriptor);
    setCapturedPhoto(canvas.toDataURL('image/jpeg'));
    setMessage('Face captured successfully! Fill the form and submit.');
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    setFaceDescriptor(null);
    setMessage('');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!faceDescriptor) {
      setError('Please capture a face photo first.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/students', {
        ...form,
        photoUrl: capturedPhoto,
        faceDescriptor
      });
      setMessage(`Student "${form.name}" registered successfully!`);
      setForm({ name: '', rollNo: '', className: '', email: '', phone: '' });
      setCapturedPhoto(null);
      setFaceDescriptor(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h2>👤 Student Registration</h2>
      {error && <p className="error-text">{error}</p>}
      {message && <p className="success-text">{message}</p>}

      <div className="registration-grid">
        <div className="camera-box">
          {!modelsReady && <p>Loading face detection models...</p>}
          {!capturedPhoto ? (
            <>
              <video ref={videoRef} autoPlay muted playsInline width="320" height="240" />
              <button onClick={handleCapture} disabled={!modelsReady}>📸 Capture Face</button>
            </>
          ) : (
            <>
              <img src={capturedPhoto} alt="Captured face" width="320" height="240" />
              <button onClick={handleRetake}>🔄 Retake</button>
            </>
          )}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>

        <form className="student-form" onSubmit={handleSubmit}>
          <input name="name" placeholder="Full Name" value={form.name} onChange={handleChange} required />
          <input name="rollNo" placeholder="Roll Number" value={form.rollNo} onChange={handleChange} required />
          <input name="className" placeholder="Class / Section" value={form.className} onChange={handleChange} />
          <input name="email" type="email" placeholder="Email (optional)" value={form.email} onChange={handleChange} />
          <input name="phone" placeholder="Phone (optional)" value={form.phone} onChange={handleChange} />
          <button type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register Student'}</button>
        </form>
      </div>
    </div>
  );
};

export default StudentRegistration;
