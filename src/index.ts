import { app } from "./app";
import { seedOwner, seedSampleServices } from "./seed";

seedOwner();
seedSampleServices();

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});