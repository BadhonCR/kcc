// ভর্তি ফর্মের মতো ছবি: মুখ খুঁজে নিজে থেকে কাটে, প্রয়োজনে টেনে ঠিক করা যায়
let faceDetector;
async function findFace(image) {
  if (!faceDetector) {
    const lib = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    const v = await import(lib + '/vision_bundle.mjs');
    faceDetector = await v.FaceDetector.createFromOptions(await v.FilesetResolver.forVisionTasks(lib + '/wasm'),
      { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' } });
  }
  return faceDetector.detect(image).detections.map(d => d.boundingBox).sort((a, b) => b.width - a.width)[0];
}

function photoPicker(box) {
  box.innerHTML = `<span>ছবি</span><img class="photo-preview" alt="বর্তমান ছবি" hidden><input type="file" accept="image/*">
    <div class="stack" hidden><canvas class="cropper" width="300" height="300"></canvas>
    <label>ছোট–বড় করুন <input type="range" min="-100" max="100" value="0"></label></div>
    <small class="muted" role="status"></small>`;
  const q = s => box.querySelector(s), file = q('input[type=file]'), zoom = q('input[type=range]'), cv = q('canvas'), g = cv.getContext('2d'), note = q('[role=status]');
  let img = null, at, base;
  const picker = {
    busy: false,
    show(url) { if (url && !img) { q('img').src = url; q('img').hidden = false; } },
    data() {
      if (!img) return '';
      let quality = .92, url = cv.toDataURL('image/jpeg', quality);
      while (url.length * .75 > 100000 && quality > .3) url = cv.toDataURL('image/jpeg', quality -= .1);
      return url;
    }
  };
  const draw = () => {
    const s = base * 2 ** (-zoom.value / 100);
    g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300);
    g.drawImage(img, at.x - s / 2, at.y - s / 2, s, s, 0, 0, 300, 300);
  };
  file.onchange = async () => {
    const chosen = file.files[0]; if (!chosen) return;
    const next = new Image(); next.src = URL.createObjectURL(chosen);
    try { await next.decode(); } catch { note.textContent = 'এই ছবিটি খোলা যাচ্ছে না, JPG বা PNG দিন'; return; }
    picker.busy = true; note.textContent = 'ছবি প্রস্তুত হচ্ছে…';
    let face; try { face = await findFace(next); } catch {}
    URL.revokeObjectURL(next.src);
    img = next; zoom.value = 0;
    base = face ? face.height * 1.4 / .65 : Math.min(img.width, img.height);
    at = face ? { x: face.originX + face.width / 2, y: face.originY + face.height * .4 } : { x: img.width / 2, y: img.height / 2 };
    q('img').hidden = true; cv.parentElement.hidden = false; draw();
    picker.busy = false;
    note.textContent = face ? 'ছবিটি টেনে সরানো ও ছোট–বড় করা যাবে।' : 'মুখ শনাক্ত হয়নি। ছবিটি টেনে ও বড় করে মুখ মাঝখানে আনুন।';
  };
  zoom.oninput = () => img && draw();
  cv.onpointerdown = e => cv.setPointerCapture(e.pointerId);
  cv.onpointermove = e => {
    if (!img || !cv.hasPointerCapture(e.pointerId)) return;
    const k = base * 2 ** (-zoom.value / 100) / cv.clientWidth;
    at.x -= e.movementX * k; at.y -= e.movementY * k; draw();
  };
  return picker;
}
