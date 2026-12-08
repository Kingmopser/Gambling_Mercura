'use strict';

const selfieInput = document.querySelector('#selfie-file');
const generateAvatar = document.querySelector('#generate-avatar');
const selfieStatus = document.querySelector('#selfie-status');
const selfieVersion = '0.10.21';
const selfieBase = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + selfieVersion;
let selfieModel;

function loadSelfieModel() {
  selfieModel ??= import(selfieBase + '/vision_bundle.mjs').then(async ({FaceLandmarker, FilesetResolver}) => {
    const files = await FilesetResolver.forVisionTasks(selfieBase + '/wasm');
    return FaceLandmarker.createFromOptions(files, {
      baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'},
      runningMode:'IMAGE',
      numFaces:2
    });
  }).catch(error => {
    selfieModel = undefined;
    throw error;
  });
  return selfieModel;
}

function readColor(context, width, height, point, radius) {
  const x = Math.max(0, Math.min(width - 1, Math.round(point.x * width)));
  const y = Math.max(0, Math.min(height - 1, Math.round(point.y * height)));
  const left = Math.max(0, x - radius);
  const top = Math.max(0, y - radius);
  const data = context.getImageData(left, top, Math.min(width-left,2*radius+1), Math.min(height-top,2*radius+1)).data;
  const pixels = [];
  for (let i=0; i<data.length; i+=4) if (data[i+3] > 200) pixels.push([data[i],data[i+1],data[i+2]]);
  pixels.sort((a,b) => a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);
  return pixels[Math.floor(pixels.length/2)] ?? [160,113,90];
}
function hexColor(rgb) {
  return '#'+rgb.map(value => Math.round(value).toString(16).padStart(2,'0')).join('');
}
function avatarFromLandmarks(canvas, points) {
  const {width,height} = canvas;
  const context = canvas.getContext('2d');
  const distance = (a,b) => Math.hypot((points[a].x-points[b].x)*width,(points[a].y-points[b].y)*height);
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const faceWidth = distance(234,454);
  const faceHeight = distance(10,152);
  const radius = Math.max(2,Math.round(faceWidth*.025));
  const cheeks = [50,280,151].map(index => readColor(context,width,height,points[index],radius));
  const skin = cheeks[0].map((_,channel) => cheeks.map(color=>color[channel]).sort((a,b)=>a-b)[1]);
  const top = points[10];
  const hairPoint = {x:top.x+(top.x-points[152].x)*.08,y:top.y+(top.y-points[152].y)*.10};
  const sampledHair = readColor(context,width,height,hairPoint,radius);
  const hairDistance = Math.hypot(...sampledHair.map((channel,index)=>channel-skin[index]));
  return {
    skin:hexColor(skin),
    hair:hairPoint.y > 0 && hairDistance > 30 ? hexColor(sampledHair) : null,
    geometry:{
      faceWidth:clamp((faceWidth/faceHeight)/.79,.79,1.22),
      eyeSpacing:clamp((distance(33,263)/faceWidth)/.77,.82,1.16),
      noseWidth:clamp((distance(129,358)/faceWidth)/.27,.72,1.3),
      mouthWidth:clamp((distance(61,291)/faceWidth)/.38,.75,1.4)
    }
  };
}

selfieInput.addEventListener('change',()=>{
  generateAvatar.disabled = !selfieInput.files.length;
  selfieStatus.textContent = '';
});
generateAvatar.addEventListener('click',async ()=>{
  const file = selfieInput.files[0];
  if (!file) return;
  if (file.size > 20*1024*1024) {
    selfieStatus.textContent = 'Choose a photo under 20 MB.';
    return;
  }
  selfieInput.disabled = generateAvatar.disabled = true;
  selfieStatus.textContent = 'Loading the face model and fitting your avatar…';
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1,768/Math.max(bitmap.width,bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext('2d',{willReadFrequently:true}).drawImage(bitmap,0,0,canvas.width,canvas.height);
    const detector = await loadSelfieModel();
    const faces = detector.detect(canvas).faceLandmarks;
    if (faces.length !== 1) {
      selfieStatus.textContent = 'Choose a clear photo with exactly one face.';
      return;
    }
    const result = avatarFromLandmarks(canvas,faces[0]);
    form.elements.skin.value = result.skin;
    if (result.hair) form.elements.hair.value = result.hair;
    draftGeometry = result.geometry;
    renderProfile();
    selfieInput.value = '';
    selfieStatus.textContent = 'Avatar ready. Refine the look below and save your profile.';
  } catch {
    selfieStatus.textContent = 'Could not process this photo. Try a JPG or PNG with an internet connection to load the model.';
  } finally {
    bitmap?.close();
    selfieInput.disabled = false;
    generateAvatar.disabled = !selfieInput.files.length;
  }
});
