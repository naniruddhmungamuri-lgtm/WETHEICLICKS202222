import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

async function findAndDelete() {
  const colNames = ['teamMembers', 'slots', 'bookings'];
  for (const colName of colNames) {
    const querySnapshot = await getDocs(collection(db, colName));
    querySnapshot.forEach(async (document) => {
      const data = document.data();
      const dataString = JSON.stringify(data).toLowerCase();
      if (dataString.includes('bhavitha') || dataString.includes('aniruddh')) {
        console.log(`Found in ${colName} doc ${document.id}:`, data);
        // We will just delete teamMembers and slots that match, or remove assignments.
        if (colName === 'teamMembers') {
           if (data.name?.toLowerCase().includes('bhavitha') || data.name?.toLowerCase().includes('aniruddh')) {
               console.log("Deleting team member:", document.id);
               await deleteDoc(doc(db, colName, document.id));
           }
        } else if (colName === 'slots') {
           if (data.assignedToName?.toLowerCase().includes('bhavitha') || data.assignedToName?.toLowerCase().includes('aniruddh')) {
               console.log("Updating slot to unassign:", document.id);
               await updateDoc(doc(db, colName, document.id), { assignedTo: null, assignedToName: null, status: 'unassigned' });
           }
        }
      }
    });
  }
}
findAndDelete().then(() => setTimeout(() => process.exit(0), 2000));
