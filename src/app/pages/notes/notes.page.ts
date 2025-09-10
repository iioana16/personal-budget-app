import { Component, OnInit } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

@Component({
  selector: 'app-notes',
  templateUrl: './notes.page.html',
  styleUrls: ['./notes.page.scss'],
})
export class NotesPage implements OnInit {

  notes: { date: string, text: string }[] = [];
  notesMonth: { date: string, text: string }[] = [];
  currentMonth!: string;

  constructor(
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore,
    private alertController: AlertController,
    private router: Router
  ) { 
  }
  
  ngOnInit() {
    this.monthName();
    this.displayNotes();
    this.displayNotesCurrentMonth();
  }

  monthName(){
    const currentDate = new Date();
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    this.currentMonth = monthNames[currentDate.getMonth()];
  }

  navigateToAnotherPage() {
    this.router.navigate(['/tabs/profile']);
  }

  async addNote() {
    const user = await this.afAuth.currentUser;
    if (!user) {
        console.error('User not authenticated.');
        return;
    }

    const alert = await this.alertController.create({
        header: 'Add Note',
        inputs: [
            {
                name: 'date',
                type: 'date',
                placeholder: 'Select Date',
            },
            {
                name: 'text',
                type: 'textarea',
                placeholder: 'Note Text',
            }
        ],
        buttons: [
            {
                text: 'Cancel',
                role: 'cancel',
            },
            {
                text: 'Add',
                handler: async (data) => {
                    try {
                        const { date, text } = data;
                        if (!date || !text) {
                            console.error('Incomplete data for adding note.');
                            return;
                        }

                        const userId = user.uid;
                        const noteDate = new Date(date);
                        const monthYear = `${noteDate.getMonth() + 1}-${noteDate.getFullYear()}`;
                        
                        const notesRef = this.firestore.collection('notes').doc(userId);
                        const notesDoc = await notesRef.get().toPromise();

                        if (notesDoc && notesDoc.exists) {
                            const monthYearNotes = (notesDoc.data() as Record<string, any>)[monthYear] || [];
                            monthYearNotes.push({ date, text });
                            await notesRef.update({ [monthYear]: monthYearNotes });
                        } else {
                            const initialData = {
                                [monthYear]: [{ date, text }]
                            };
                            await notesRef.set(initialData, { merge: true });
                        }

                        console.log('Note added successfully.');
                        await this.displayNotes();
                        await this.displayNotesCurrentMonth();
                    } catch (error) {
                        console.error('Error adding note:', error);
                    }
                }
            }
        ]
    });

    await alert.present();
  }

  async displayNotes() {
    const user = await this.afAuth.currentUser;
    if (!user) {
      console.error('User not authenticated.');
      return;
    }
  
    const userId = user.uid;
    const notesRef = this.firestore.collection('notes').doc(userId);
    const notesDoc = await notesRef.get().toPromise();
  
    if (notesDoc && notesDoc.exists) {
      const notesData = notesDoc.data() as Record<string, any>;
  
      this.notes = [];
  
      Object.keys(notesData).forEach(monthYear => {
        const monthYearNotes = notesData[monthYear];
        if (Array.isArray(monthYearNotes)) {
          monthYearNotes.forEach((note: any) => {
            // verificam daca au data si text
            if (note && note.date && note.text) {
              this.notes.push(note); // adaugam in array
            } else {
              console.error('Invalid note data:', note);
            }
          });
        } 
      });
  
      // sortam dupa data descrescator: de la ce mai noua la cea mai veche
      this.notes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
    } else {
      console.log('No notes found.');
    }
  }  

  async deleteNote(note: { date: string, text: string }) {
    const alert = await this.alertController.create({
      header: 'Confirm Delete',
      message: 'Are you sure you want to delete this note?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          handler: async () => {
            const user = await this.afAuth.currentUser;
            if (!user) {
              console.error('User not authenticated.');
              return;
            }

            const userId = user.uid;
            const notesRef = this.firestore.collection('notes').doc(userId);
            const notesDoc = await notesRef.get().toPromise();

            if (notesDoc && notesDoc.exists) {
              const notesData = notesDoc.data() as Record<string, any>;

              Object.keys(notesData).forEach(monthYear => {
                const monthYearNotes = notesData[monthYear] as { date: string, text: string }[];
                const filteredNotes = monthYearNotes.filter(n => n.date !== note.date || n.text !== note.text);
                notesData[monthYear] = filteredNotes;
              });

              await notesRef.set(notesData, { merge: true });
              console.log('Note deleted successfully.');
              await this.displayNotes(); 
              await this.displayNotesCurrentMonth();
            } else {
              console.log('No notes found.');
            }
          }
        }
      ]
    });

    await alert.present();
  }


  async displayNotesCurrentMonth() {
    const user = await this.afAuth.currentUser;
    if (!user) {
        console.error('User not authenticated.');
        return;
    }

    const userId = user.uid;
    const notesRef = this.firestore.collection('notes').doc(userId);
    const notesDoc = await notesRef.get().toPromise();

    if (notesDoc && notesDoc.exists) {
        const notesData = notesDoc.data() as Record<string, any>;

        this.notesMonth = [];

        // luna si an curent
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth() + 1; // pt ca luniile incep de la 0
        const currentYear = currentDate.getFullYear();

        // verificam fiecare notita 
        Object.keys(notesData).forEach(monthYear => {
            const [month, year] = monthYear.split('-').map(Number); // descompunem stringul monthYear in luna si an 
            if (month === currentMonth && year === currentYear) {
                const monthYearNotes = notesData[monthYear] as { date: string, text: string }[];
                monthYearNotes.forEach(note => {
                    const noteDate = new Date(note.date);
                    if (noteDate.getMonth() + 1 === currentMonth && noteDate.getFullYear() === currentYear) {
                        this.notesMonth.push(note);
                    }
                });
            }
        });

        // sortam dupa data de la cea care urmeaza la cea mai departata
        this.notesMonth.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else {
        console.log('No notes found.');
    }
  }
}