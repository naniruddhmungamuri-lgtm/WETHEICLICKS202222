import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

async function list() {
  const colNames = ['teamMembers', 'slots', 'bookings'];
  for (const colName of colNames) {
    const querySnapshot = await getDocs(collection(db, colName));
    querySnapshot.forEach(async (document) => {
      console.log(`Found in ${colName} doc ${document.id}:`, document.data());
    });
  }
}
list().then(() => setTimeout(() => process.exit(0), 1000));
