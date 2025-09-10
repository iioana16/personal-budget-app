import { Component, OnInit } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { map } from 'rxjs/operators';
import { UserService } from '../shared/user.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss']
})
export class Tab2Page implements OnInit {

  userId!: string;
  selectedDate: string = new Date().toISOString();
  expenses: any[] = []; 
  filteredExpenses: any[] = [];
  currencyName: string = '';

  ngOnInit() {
    this.getUserId();
    this.fetchCurrencyName();
  }

  constructor(
    private firestore: AngularFirestore,
    private afAuth: AngularFireAuth,
    private userService: UserService 
  ) {
  }

  getUserId(){
    this.afAuth.authState.subscribe(user => {
      if (user) {
        this.userId = user.uid;
      }
    });
  }

  private fetchCurrencyName() {
    this.userService.fetchCurrencyName().subscribe(name => {
      this.currencyName = name;
    });
  }
    
  async getExpensesForDate(event: any) {
    try {
      const selectedDateTime: string = event?.detail?.value;
    
      if (!selectedDateTime) {
        console.error('Selected date is invalid.');
        return;
      }
    
      const selectedDate: string = selectedDateTime.split('T')[0];
    
      if (!this.userId) {
        console.error('User ID is not available.');
        return;
      }
    
      // console.log('Selected date:', selectedDate);
      // console.log('User ID:', userId);
    
      const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);
    
      expensesCategoryRef.valueChanges().pipe(
        map((doc: any) => {
          if (!doc) {
            throw new Error('Document does not exist.');
          }
          return doc;
        })
      ).subscribe((data: any) => {
        const filteredExpenses: any[] = [];
        for (const category in data) {
          if (data.hasOwnProperty(category)) {
            const categoryData = data[category];
            const fixedExpenses = categoryData['fixed'] || [];
            const noFixedExpenses = categoryData['nofixed'] || [];
    
            const filteredFixedExpenses = fixedExpenses.filter((expense: any) => {
              const expenseDate = expense.date.split('T')[0];
              return expenseDate === selectedDate;
            });
  
            const filteredNoFixedExpenses = noFixedExpenses.filter((expense: any) => {
              const expenseDate = expense.date.split('T')[0];
              return expenseDate === selectedDate;
            });
  
            filteredExpenses.push(...filteredFixedExpenses, ...filteredNoFixedExpenses);
          }
        }
        this.filteredExpenses = filteredExpenses;
      }, error => {
        console.error('Error getting expenses for date:', error);
      });
    } catch (error) {
      console.error('Error getting expenses for date:', error);
    }
  }
  
}

