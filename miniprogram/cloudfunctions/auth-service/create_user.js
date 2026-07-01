const tcb = require('@cloudbase/node-sdk');
const bcrypt = require('bcryptjs');

const app = tcb.init({ env: 'cloudbase-8gq37b77786d5313' });
const db = app.database();

async function main() {
    const username = 'admin';
    const plainPassword = 'Admin123456';
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const exist = await db.collection('users').where({ username: username }).get();

    if (exist.data.length > 0) {
        console.log('User exists, updating password hash...');
        await db.collection('users').doc(exist.data[0]._id).update({
            password_hash: passwordHash,
            nickname: 'Admin',
            role: 'admin',
            is_pro: true,
            status: 1,
            updated_at: new Date()
        });
    } else {
        console.log('Creating new admin user...');
        await db.collection('users').add({
            username: username,
            password_hash: passwordHash,
            nickname: 'Admin',
            role: 'admin',
            is_pro: true,
            status: 1,
            created_at: new Date(),
            updated_at: new Date()
        });
    }

    console.log('');
    console.log('=== TEST ACCOUNT READY ===');
    console.log('Username: admin');
    console.log('Password: Admin123456');
    console.log('Role: admin');
}

main().catch(err => console.error('Error:', err));
