import { createApp } from './app';

const PORT = Number(process.env.PORT || 3001);
const { app } = createApp();

app.listen(PORT, () => {
  console.log(`D&D 2024 Character Creator API listening on http://localhost:${PORT}`);
});
