import { config } from './config';
import { createDatabase } from './db/database';
import { createApp } from './app';

const db = createDatabase(config.dbPath);
const app = createApp(db);

app.listen(config.port, () => {
  console.log(`TicketVault API listening on http://localhost:${config.port}`);
});
