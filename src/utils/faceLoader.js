import * as faceapi from 'face-api.js';

let modelsLoaded = false;

// Loads all face-api.js models needed for detection + recognition.
// Models must be placed in /public/models (see README for download instructions).
export const loadFaceModels = async () => {
  if (modelsLoaded) return;
  const MODEL_URL = process.env.PUBLIC_URL + '/models';

  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
  ]);

  modelsLoaded = true;
};

// Detects a single face in an image/video element and returns its 128-length descriptor
export const getFaceDescriptor = async (imageOrVideoEl) => {
  const detection = await faceapi
    .detectSingleFace(imageOrVideoEl, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) return null;
  return Array.from(detection.descriptor);
};

// Builds a FaceMatcher from all registered students to compare live faces against
export const buildFaceMatcher = (students, threshold = 0.5) => {
  const labeledDescriptors = students.map((s) => {
    return new faceapi.LabeledFaceDescriptors(
      s._id,
      [new Float32Array(s.faceDescriptor)]
    );
  });
  return new faceapi.FaceMatcher(labeledDescriptors, threshold);
};
