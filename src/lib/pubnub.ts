import PubNub from 'pubnub';

// Cache the configuration check result to prevent excessive re-computation
let configCheckCache: boolean | null = null;

// Helper function to check if PubNub is properly configured
export const isPubNubConfigured = (): boolean => {
  const publishKey = import.meta.env.VITE_PUBNUB_PUBLISH_KEY;
  const subscribeKey = import.meta.env.VITE_PUBNUB_SUBSCRIBE_KEY;
  
  console.log('🔧 PubNub Configuration Check:');
  console.log('🔧 VITE_PUBNUB_PUBLISH_KEY:', publishKey ? 'Set' : 'Missing');
  console.log('🔧 VITE_PUBNUB_SUBSCRIBE_KEY:', subscribeKey ? 'Set' : 'Missing');
  console.log('🔧 Environment variables loaded:', !!publishKey && !!subscribeKey);
  
  return !!(publishKey && subscribeKey);
};

// Get PubNub configuration at runtime
const getPubNubConfig = () => {
  const publishKey = import.meta.env.VITE_PUBNUB_PUBLISH_KEY || '';
  const subscribeKey = import.meta.env.VITE_PUBNUB_SUBSCRIBE_KEY || '';
  const uuid = import.meta.env.VITE_PUBNUB_UUID || 'quiz-app-' + Math.random().toString(36).substr(2, 9);
  
  console.log('🔧 Creating PubNub configuration with:');
  console.log('🔧 Publish Key:', publishKey ? `${publishKey.substring(0, 15)}...` : 'Missing');
  console.log('🔧 Subscribe Key:', subscribeKey ? `${subscribeKey.substring(0, 15)}...` : 'Missing');
  console.log('🔧 UUID:', uuid);
  
  return {
    publishKey,
    subscribeKey,
    uuid,
    // Minimal configuration for questions/answers only
    presenceTimeout: 60,
    heartbeatInterval: 30,
    // Disable features we don't need
    restore: false,
    presence: false,
  };
};

// Create PubNub instance only when properly configured
export const pubnub = isPubNubConfigured() ? new PubNub(getPubNubConfig()) : null;

// Debug logging
if (import.meta.env.DEV) {
  console.log('PubNub Configuration Status:', {
    hasPublishKey: !!import.meta.env.VITE_PUBNUB_PUBLISH_KEY,
    hasSubscribeKey: !!import.meta.env.VITE_PUBNUB_SUBSCRIBE_KEY,
    publishKeyValid: import.meta.env.VITE_PUBNUB_PUBLISH_KEY?.startsWith('pub-c-'),
    subscribeKeyValid: import.meta.env.VITE_PUBNUB_SUBSCRIBE_KEY?.startsWith('sub-c-'),
    isConfigured: isPubNubConfigured(),
    pubnubInstance: !!pubnub
  });
  
  if (pubnub) {
    console.log('🚀 PubNub instance created successfully');
    console.log('📡 PubNub config:', {
      uuid: getPubNubConfig().uuid,
      presenceTimeout: getPubNubConfig().presenceTimeout,
      heartbeatInterval: getPubNubConfig().heartbeatInterval
    });
  } else {
    console.log('❌ PubNub instance creation failed');
  }
}

// Helper function to get current user UUID
export const getCurrentUserUUID = (): string => {
  return getPubNubConfig().uuid;
};

// Export configuration for debugging
export const getPubNubConfigDebug = () => ({
  ...getPubNubConfig(),
  // Don't expose actual keys in logs
  publishKey: import.meta.env.VITE_PUBNUB_PUBLISH_KEY ? '[CONFIGURED]' : '[NOT CONFIGURED]',
  subscribeKey: import.meta.env.VITE_PUBNUB_SUBSCRIBE_KEY ? '[CONFIGURED]' : '[NOT CONFIGURED]',
});

export default pubnub;
