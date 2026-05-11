const btn = document.getElementById('btn');
const status = document.getElementById('status');

btn.addEventListener('click', async () => {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (!username || !password) {
    setStatus('Please enter your username and password.', 'error');
    return;
  }

  btn.disabled = true;
  setStatus('Downloading… this may take a moment.');

  const result = await window.api.download(username, password);

  btn.disabled = false;

  if (result.success) {
    setStatus(`✓ Saved as ${result.filename}`, 'success');
  } else {
    setStatus(`Error: ${result.error}`, 'error');
  }
});

function setStatus(msg, type = '') {
  status.textContent = msg;
  status.className = type;
}
