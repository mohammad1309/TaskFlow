const fetch = global.fetch;
async function test() {
  try {
    let res = await fetch('http://localhost:3000/api/auth/signup', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({username:'testuser', password:'testpass'})
    });
    let data = await res.json();
    console.log('Signup status', res.status, data);
    // Attempt login
    res = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({username:'testuser', password:'testpass'})
    });
    data = await res.json();
    console.log('Login status', res.status, data);
  } catch (e) {
    console.error('Error', e);
  }
}

test();
