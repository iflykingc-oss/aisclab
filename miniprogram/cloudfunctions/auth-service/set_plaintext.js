const tcb = require('@cloudbase/node-sdk');
const app = tcb.init({ env: 'cloudbase-8gq37b77786d5313' });
const db = app.database();

async function main() {
    // Set plaintext password for admin user (for direct DB login fallback)
    const res = await db.collection('users').where({ username: 'admin' }).update({
        password: 'admin123'
    });
    console.log('Updated:', res);

    // Verify
    const user = await db.collection('users').where({ username: 'admin' }).get();
    const u = user.data[0];
    console.log('Admin password field:', u.password ? u.password.substring(0, 10) + '...' : 'MISSING');
    console.log('password_hash field:', u.password_hash ? 'EXISTS' : 'MISSING');
}

main().catch(e => console.error('Error:', e.message, e.code));
