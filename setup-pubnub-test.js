#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔌 PubNub Test Setup Script');
console.log('============================\n');

// Check if .env.local exists
const envPath = path.join(__dirname, '.env.local');
if (!fs.existsSync(envPath)) {
    console.log('❌ .env.local file not found!');
    console.log('Please make sure you have a .env.local file with your PubNub keys.');
    process.exit(1);
}

// Read and parse .env.local
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};

envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
        envVars[key.trim()] = valueParts.join('=').trim();
    }
});

// Extract PubNub keys
const publishKey = envVars.VITE_PUBNUB_PUBLISH_KEY;
const subscribeKey = envVars.VITE_PUBNUB_SUBSCRIBE_KEY;

if (!publishKey || !subscribeKey) {
    console.log('❌ PubNub keys not found in .env.local!');
    console.log('Make sure you have:');
    console.log('  VITE_PUBNUB_PUBLISH_KEY=your_publish_key');
    console.log('  VITE_PUBNUB_SUBSCRIBE_KEY=your_subscribe_key');
    process.exit(1);
}

console.log('✅ PubNub keys found in .env.local:');
console.log(`📤 Publish Key: ${publishKey.substring(0, 20)}...`);
console.log(`📥 Subscribe Key: ${subscribeKey.substring(0, 20)}...\n`);

console.log('🚀 To test PubNub connectivity:');
console.log('1. Open pubnub-connectivity-test.html in your browser');
console.log('2. Copy and paste these keys into the configuration fields:');
console.log(`   Publish Key: ${publishKey}`);
console.log(`   Subscribe Key: ${subscribeKey}`);
console.log('3. Click "Test Configuration"');
console.log('4. Click "Connect to PubNub"');
console.log('5. Subscribe to the "question" and "answer" channels');
console.log('6. Try publishing test messages\n');

console.log('📋 Test Channels (same as your quiz app):');
console.log('   - question: for admin to send questions to players');
console.log('   - answer: for players to send answers to admin\n');

console.log('🔍 This will help isolate whether the issue is:');
console.log('   - PubNub service connectivity');
console.log('   - Your PubNub keys');
console.log('   - Network/firewall issues');
console.log('   - Or something in your React app code\n');

// Create a simple test config file
const testConfig = {
    publishKey,
    subscribeKey,
    channels: ['question', 'answer'],
    testMessage: {
        type: 'TEST',
        message: 'Hello from test script!',
        timestamp: new Date().toISOString()
    }
};

const configPath = path.join(__dirname, 'pubnub-test-config.json');
fs.writeFileSync(configPath, JSON.stringify(testConfig, null, 2));

console.log(`📁 Test configuration saved to: ${configPath}`);
console.log('You can use this file to quickly populate the test form.\n');

console.log('🎯 Expected Results:');
console.log('✅ If successful: You should see "Connected to PubNub" and be able to publish/receive messages');
console.log('❌ If failed: Check the error logs for specific connection issues');

