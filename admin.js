const loginForm = document.getElementById('login-form');
const loginScreen = document.getElementById('login-screen');
const dashboard = document.getElementById('dashboard');
const loginError = document.getElementById('login-error');
const postForm = document.getElementById('post-form');
const postList = document.getElementById('post-list');
const storageKey = 'impact-reports-demo-posts';
const databaseName = 'impact-reports-demo-files';
let objectUrls = [];

function openFileDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('files');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storePostFiles(postId, imageFile, reportFile) {
  if (!imageFile && !reportFile) return;

  const database = await openFileDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('files', 'readwrite');
      if (imageFile) transaction.objectStore('files').put(imageFile, `${postId}:image`);
      if (reportFile) transaction.objectStore('files').put(reportFile, `${postId}:report`);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('File storage was interrupted.'));
    });
  } finally {
    database.close();
  }
}

async function getPostFile(postId, kind) {
  const database = await openFileDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction('files', 'readonly')
        .objectStore('files')
        .get(`${postId}:${kind}`);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

async function deletePostFile(postId, kind) {
  const database = await openFileDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('files', 'readwrite');
      transaction.objectStore('files').delete(`${postId}:${kind}`);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('File deletion was interrupted.'));
    });
  } finally {
    database.close();
  }
}

function loadPosts() {
  const stored = localStorage.getItem(storageKey);
  if (!stored) return [];

  const posts = JSON.parse(stored);
  if (!Array.isArray(posts)) throw new Error('Saved posts have an invalid format.');
  return posts;
}

async function renderPosts() {
  objectUrls.forEach(url => URL.revokeObjectURL(url));
  objectUrls = [];
  const posts = loadPosts();
  const published = posts.filter(post => post.status === 'published').length;
  document.getElementById('total-count').textContent = String(posts.length);
  document.getElementById('published-count').textContent = String(published);
  document.getElementById('draft-count').textContent = String(posts.length - published);
  postList.replaceChildren();

  if (!posts.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No posts yet. Create your first post to get started.';
    postList.append(empty);
    return;
  }

  try {
    for (const post of posts.slice().reverse()) {
      const item = document.createElement('article');
      item.className = 'post-item';
      const details = document.createElement('div');
      const title = document.createElement('h3');
      const description = document.createElement('p');
      const status = document.createElement('span');
      title.textContent = post.title;
      description.textContent = post.description;
      status.className = 'post-status';
      status.textContent = post.status;
      details.append(title, description);
      if (post.imageName || post.reportName) {
        const attachments = document.createElement('div');
        attachments.className = 'post-attachments';
        for (const [kind, name] of [['image', post.imageName], ['report', post.reportName]]) {
          if (!name) continue;
          const file = await getPostFile(post.id, kind);
          if (!file) continue;
          const url = URL.createObjectURL(file);
          objectUrls.push(url);

          if (kind === 'report') {
            const viewLink = document.createElement('a');
            viewLink.href = url;
            viewLink.target = '_blank';
            viewLink.rel = 'noreferrer';
            viewLink.textContent = 'View report';

            const downloadLink = document.createElement('a');
            downloadLink.href = url;
            downloadLink.download = name;
            downloadLink.textContent = 'Download report';

            const deleteButton = document.createElement('button');
            deleteButton.className = 'delete-report-button';
            deleteButton.type = 'button';
            deleteButton.dataset.deleteReport = post.id;
            deleteButton.textContent = 'Delete report';
            deleteButton.setAttribute('aria-label', `Delete report ${name}`);
            attachments.append(viewLink, downloadLink, deleteButton);
          } else {
            const fileLink = document.createElement('a');
            fileLink.href = url;
            fileLink.textContent = `View ${name}`;
            fileLink.target = '_blank';
            fileLink.rel = 'noreferrer';
            attachments.append(fileLink);
          }
        }
        details.append(attachments);
      }
      item.append(details, status);
      postList.append(item);
    }
  } catch (error) {
    postList.replaceChildren();
    const failure = document.createElement('p');
    failure.className = 'empty-state';
    failure.textContent = `Could not load saved files: ${error.message}`;
    postList.append(failure);
  }
}

function showDashboard() {
  loginScreen.hidden = true;
  dashboard.hidden = false;
  renderPosts();
}

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(loginForm);
  if (data.get('username') !== 'admin' || data.get('password') !== 'agroeco-demo') {
    loginError.textContent = 'Incorrect username or password.';
    return;
  }
  sessionStorage.setItem('impact-reports-demo-session', 'signed-in');
  loginError.textContent = '';
  showDashboard();
});

document.getElementById('sign-out').addEventListener('click', () => {
  sessionStorage.removeItem('impact-reports-demo-session');
  dashboard.hidden = true;
  loginScreen.hidden = false;
  loginForm.reset();
});

function showView(viewName) {
  const target = viewName === 'create'
    ? document.getElementById('create-post')
    : viewName === 'posts'
      ? document.getElementById('manage-posts')
      : document.getElementById('overview-view');

  document.querySelectorAll('.side-link').forEach(button => {
    button.classList.toggle('selected', button.dataset.view === viewName);
  });
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (viewName === 'create') {
    document.getElementById('post-title').focus({ preventScroll: true });
  }
}

document.querySelectorAll('.side-link').forEach(button => {
  button.addEventListener('click', () => showView(button.dataset.view));
});

document.querySelectorAll('[data-go]').forEach(button => {
  button.addEventListener('click', () => showView(button.dataset.go));
});

postList.addEventListener('click', async event => {
  const button = event.target.closest('[data-delete-report]');
  if (!button) return;

  const postId = button.dataset.deleteReport;
  const posts = loadPosts();
  const post = posts.find(item => item.id === postId);
  if (!post || !post.reportName) return;
  if (!window.confirm(`Delete the report "${post.reportName}"? This cannot be undone.`)) return;

  button.disabled = true;
  try {
    await deletePostFile(post.id, 'report');
    post.reportName = '';
    localStorage.setItem(storageKey, JSON.stringify(posts));
    await renderPosts();
  } catch (error) {
    button.disabled = false;
    document.getElementById('post-list').setAttribute('aria-label', `Could not delete report: ${error.message}`);
    window.alert(`Could not delete the report: ${error.message}`);
  }
});

postForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submitter = event.submitter;
  const data = new FormData(postForm);
  const imageFile = data.get('imageFile');
  const reportFile = data.get('reportFile');
  const validImageType = imageFile.type.startsWith('image/') && imageFile.type !== 'image/svg+xml';
  const validImageExtension = /\.(jpe?g|png|gif|webp|bmp|avif)$/i.test(imageFile.name);
  if (imageFile.size && !validImageType && !validImageExtension) {
    document.getElementById('form-message').textContent = 'Please choose a valid image file.';
    return;
  }
  if (reportFile.size &&
      (reportFile.type && reportFile.type !== 'application/pdf' || !/\.pdf$/i.test(reportFile.name))) {
    document.getElementById('form-message').textContent = 'Please choose a PDF report file.';
    return;
  }

  const post = {
    id: crypto.randomUUID(),
    title: String(data.get('title')).trim(),
    description: String(data.get('description')).trim(),
    imageName: imageFile.size ? imageFile.name : '',
    reportName: reportFile.size ? reportFile.name : '',
    status: submitter.value
  };

  try {
    const posts = loadPosts();
    await storePostFiles(post.id, imageFile.size ? imageFile : null, reportFile.size ? reportFile : null);
    posts.push(post);
    localStorage.setItem(storageKey, JSON.stringify(posts));
    document.getElementById('form-message').textContent =
      post.status === 'published' ? 'Post published in this browser.' : 'Draft saved in this browser.';
    postForm.reset();
    renderPosts();
  } catch (error) {
    document.getElementById('form-message').textContent = `Could not save the post: ${error.message}`;
  }
});

document.querySelectorAll('a[href="index.html"]').forEach(link => {
  link.addEventListener('click', () => sessionStorage.removeItem('impact-reports-demo-session'));
});

if (sessionStorage.getItem('impact-reports-demo-session') === 'signed-in') {
  showDashboard();
}
