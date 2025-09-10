import { Component, OnInit } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { NavController, AlertController} from '@ionic/angular';
import { Router } from '@angular/router';
import { ThemeService } from '../../theme.service';
import { UserService } from '../../shared/user.service';

// datele utilizatorului
interface UserData {
  firstName: string;
}

// Pt Notite
interface Note {
  date: string;
  text: string;
  checked: boolean;
}

//pt cheltuieli
interface ExpensesData {
  [key: string]: {
    totalFixed: number;
    totalNofixed: number;
  };
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
})
export class ProfilePage implements OnInit {
  //pt darkmode
  themeToggle = false;

  userId!: string;
  userName!: string;
  currencyName: string = '';
  month!: number;
  year!: number;
  
  totalFixedIncome: number = 0;
  totalNofixedIncome: number = 0;
  totalIncome: number = 0;
  
  notes: Note[] = [];
  currentMonth!: string;

  totalFixedExpenses: number = 0;
  totalNofixedExpenses: number = 0;
  totalExpenses: number = 0;

  constructor(
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore,
    private navCtrl: NavController,
    private alertController: AlertController,
    private router: Router,
    private themeService: ThemeService,
    private userService: UserService 
  ) {
  }

  ngOnInit() {
    this.themeToggle = this.themeService.getIsDarkTheme();//sa se pastreze si dupa refesh
    this.toggleDarkTheme();

    this.currentMonth = this.userService.monthName(); 

    this.afAuth.authState.subscribe(user => {
      if (user) {
        this.userId = user.uid;
        this.firestore.collection('users').doc<UserData>(user.uid).valueChanges().subscribe(userData => {
          this.userName = userData?.firstName || 'Utilizator';
        });
        this.fetchIncomeTotals();
        this.calculateTotalExpenses();
        this.displayNotesCurrentMonth();
      }
    });

    this.fetchCurrencyName();
  }

  toggleChange() {
    this.themeService.setIsDarkTheme(this.themeToggle);
    this.toggleDarkTheme();
  }

  toggleDarkTheme() {
    document.body.classList.toggle('dark', this.themeToggle);
  }

  async logout() {
    const alert = await this.alertController.create({
      header: 'Logout Confirmation',
      message: 'Are you sure you want to log out?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Logout',
          handler: async () => {
            try {
              await this.afAuth.signOut();
              // redirectionare spre pag welcome dupa logout
              this.navCtrl.navigateForward('/welcome'); 
            } catch (error) {
              console.error('Error logging out:', error);
            }
          }
        }
      ]
    });
  
    await alert.present();
  }

  private fetchCurrencyName() {
    this.userService.fetchCurrencyName().subscribe(name => {
      this.currencyName = name;
    });
  }

  fetchIncomeTotals() {
    const incomeCollectionRef = this.firestore.collection('income').doc(this.userId);
    incomeCollectionRef.valueChanges().subscribe((data: any) => {
      if (data) {
        this.totalFixedIncome = data.totalFixedIncome || 0;
        this.totalNofixedIncome = data.totalNofixedIncome || 0;
        this.totalIncome = this.totalFixedIncome + this.totalNofixedIncome;
      }
    });
  }

  navigateToAnotherPage(pageName: string) {
    this.router.navigate([`/${pageName}`]);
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

      this.notes = [];

      // obtinem luna si an curent
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();

      // adaugam doar notes din luna si an curent
      Object.keys(notesData).forEach(monthYear => {
        const [month, year] = monthYear.split('-').map(Number);
        if (month === currentMonth && year === currentYear) {
          const monthYearNotes = notesData[monthYear] as Note[];
          monthYearNotes.forEach(note => {
            this.notes.push(note);
          });
        }
      });

      // sortam notes crescator dupa data
      this.notes.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else {
      console.log('No notes found.');
    }
  }

  checkboxChanged(note: Note) {
    // salvam starea checkbox in baza de date
    this.afAuth.currentUser.then(async (user) => {
        if (user) {
            const userId = user.uid;
            const notesRef = this.firestore.collection('notes').doc(userId);
            const notesDoc = await notesRef.get().toPromise();

            if (notesDoc && notesDoc.exists) {
                const notesData = notesDoc.data() as Record<string, any>;
                const noteDate = new Date(note.date);
                const monthYear = `${noteDate.getMonth() + 1}-${noteDate.getFullYear()}`;

                // verificam daca exista nota pentru luna si anul curent
                if (notesData[monthYear]) {
                    // actualizam stare checkbox pt notita curenta a notitei
                    const updatedNotes = notesData[monthYear].map((n: Note) => {
                        if (n.date === note.date && n.text === note.text) {
                            return { ...n, checked: note.checked };
                        }
                        return n;
                    });

                    await notesRef.update({ [monthYear]: updatedNotes });
                    //console.log('Checkbox state updated successfully.');
                } else {
                    console.error('No notes found for the current month and year.');
                }
            } else {
                console.error('No notes document found for the user.');
            }
        }
    }).catch(error => {
        console.error('Error fetching current user:', error);
    });
  }

  //expenses total
  async calculateTotalExpenses(): Promise<void> {
    try {
      const user = await this.afAuth.currentUser;
      if (!user) {
        console.error('User not authenticated.');
        return;
      }
  
      const userId = user.uid;
      const expensesCollectionRef = this.firestore.collection('expenses_category');
      const expensesSnapshot = await expensesCollectionRef.doc(userId).get().toPromise();
  
      // verificam daca snapshot-ul exista si este definit
      if (expensesSnapshot && expensesSnapshot.exists) {
        const expensesData = expensesSnapshot.data() as ExpensesData;
  
        // verificam daca date definite si de tip corect
        if (expensesData && typeof expensesData === 'object') {
          
          this.totalFixedExpenses = 0;
          this.totalNofixedExpenses = 0;
  
          Object.keys(expensesData).forEach((category: string) => {
            const categoryData = expensesData[category];
  
            // verificam daca categoria are valori definite si de tip numar
            if (categoryData && typeof categoryData === 'object' && typeof categoryData.totalFixed === 'number' && typeof categoryData.totalNofixed === 'number') {
              this.totalFixedExpenses =  this.totalFixedExpenses + categoryData.totalFixed;
              this.totalNofixedExpenses = this.totalNofixedExpenses + categoryData.totalNofixed;
            } else {
              console.error('Invalid expenses category data format:', categoryData);
            }
          });
  
          // calculam suma finala fixed+nofixed
          this.totalExpenses = this.totalFixedExpenses + this.totalNofixedExpenses;
        } else {
          console.log('Invalid expenses data format:', expensesData);
        }
      } else {
        console.log('Expenses document not found or snapshot is undefined.');
      }
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  }
}

