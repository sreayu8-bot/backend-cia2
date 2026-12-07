import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  const isProduction = process.env.NODE_ENV === 'production';
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/purchaserequest_flow';
  const isCloudUri = uri.startsWith('mongodb+srv://') || uri.includes('@');

  try {
    const timeout = isCloudUri || isProduction ? 10000 : 3000;
    console.log(`[MongoDB] Connecting to ${isCloudUri ? 'Cloud Database' : uri} (Timeout: ${timeout}ms)...`);

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: timeout,
    });
    console.log(`[MongoDB] Connected successfully to ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (error: any) {
    console.warn(`[MongoDB] Primary connection attempt failed: ${error.message}`);

    // In production with a cloud URI, report error clearly
    if (isProduction && isCloudUri) {
      console.error('[MongoDB Error] Could not connect to production MongoDB URI. Please verify IP whitelist (0.0.0.0/0) and credentials in Render environment variables.');
      throw error;
    }

    // In local development or fallback mode, initialize Memory Server
    console.log('[MongoDB] Initializing In-Memory MongoDB fallback for local development...');
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create({
        instance: {
          dbName: 'purchaserequest_flow',
        },
      });
      const memoryUri = mongod.getUri();
      await mongoose.connect(memoryUri);
      console.log(`[MongoDB] Connected successfully to In-Memory MongoDB at ${memoryUri}`);

      // Handle process exit cleanly
      process.on('SIGINT', async () => {
        await mongoose.disconnect();
        await mongod.stop();
        process.exit(0);
      });
      process.on('SIGTERM', async () => {
        await mongoose.disconnect();
        await mongod.stop();
        process.exit(0);
      });
    } catch (fallbackError) {
      console.error('[MongoDB] Failed to connect to memory server fallback:', fallbackError);
      throw fallbackError;
    }
  }
};
