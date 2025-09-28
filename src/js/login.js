const loginForm = document.getElementById('loginForm');

function showError(message) {
  let errorEl = document.getElementById('loginError');
  if (!errorEl) {
    errorEl = document.createElement('div');
    errorEl.id = 'loginError';
    errorEl.style.color = 'red';
    errorEl.style.marginTop = '8px';
    loginForm.appendChild(errorEl);
  }
  errorEl.textContent = message;
}

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const voter_id = document.getElementById('voter-id').value.trim();
  const password = document.getElementById('password').value.trim();
  const token = voter_id;

  if (!voter_id || !password) {
    showError('Please enter both Voter ID and Password.');
    return;
  }

  fetch(`/api/login?voter_id=${encodeURIComponent(voter_id)}&password=${encodeURIComponent(password)}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  })
    .then(async (response) => {
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`${response.status} ${response.statusText}${text ? `: ${text}` : ''}`);
      }
      return response.json();
    })
    .then((data) => {
      if (data.role === 'admin') {
        localStorage.setItem('jwtTokenAdmin', data.token);
        window.location.replace(`http://127.0.0.1:8080/admin.html?Authorization=Bearer ${localStorage.getItem('jwtTokenAdmin')}`);
      } else if (data.role === 'user') {
        localStorage.setItem('jwtTokenVoter', data.token);
        window.location.replace(`http://127.0.0.1:8080/index.html?Authorization=Bearer ${localStorage.getItem('jwtTokenVoter')}`);
      } else {
        showError('Unexpected response.');
      }
    })
    .catch((error) => {
      console.error('Login failed:', error);
      showError('Login failed. Ensure the API is running and credentials are correct.');
    });
});
