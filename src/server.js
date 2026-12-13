import mongoose from 'mongoose';
import { User, Project, Membership, Session } from './models.js';
import { createApp } from './app.js';
const port = Number(process.env.PORT || 3000);
async function start() {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/teamsync');
    await Promise.all([User, Project, Membership, Session].map(Model => Model.init()));
    const server = createApp().listen(port, () => console.log(`TeamSync running at http://localhost:${port}`));
    server.on('error', async (error) => {
        console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Stop the other server or set PORT.` : `Server startup failed: ${error.message}`);
        await mongoose.disconnect();
        process.exitCode = 1;
    });
}
start().catch(async (error) => {
    console.error(`TeamSync startup failed: ${error.message}. Check MongoDB and server configuration.`);
    await mongoose.disconnect();
    process.exitCode = 1;
});
