import { initializeApp } from 'firebase/app';
import { getFirestore, doc, deleteDoc } from 'firebase/firestore';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

async function del() {
  await deleteDoc(doc(db, 'slots', 'SLOT-907'));
  await deleteDoc(doc(db, 'bookings', 'BK-1567')); // Also delete the booking if it's there
  console.log("Deleted SLOT-907 and BK-1567");
}
del().then(() => setTimeout(() => process.exit(0), 1000));
