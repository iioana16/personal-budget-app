import { Component, OnInit } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore} from '@angular/fire/compat/firestore';
import { AlertController } from '@ionic/angular';
import { ModalController } from '@ionic/angular';
import { ModalExpensesPage } from '../modal-expenses/modal-expenses.page';
import { ChangeDetectorRef } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { of } from 'rxjs';

interface ExpenseCategoryData {
  [categoryName: string]: {
    fixed: any[];
    nofixed: any[];
    totalFixed?: number;
    totalNofixed?: number;
  };
}

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss']
})

export class Tab3Page implements OnInit {
  segment: string = 'expenses';
  currentMonth!: string;
  userId!: string;
  categoryChunks: any[] = [];
  expenseCategoryFields: string[] = [];
  newCategoryName: string = '';

  currencyName: string = '';
  categoryTotals: any = {};


  fixed: string = 'fixed';

  totalFixedIncome: number = 0;
  totalNofixedIncome: number = 0;

  staticCategories: string[] = [
    "Food & Drink",
    "Transportation",
    "Housing & Utilities",
    "Personal Care",
    "Shopping",
    "Health Care",
    "Membership",
    "Giving"
  ];

  dynamicCategories: string[] = [];

  //pt income
  categoryFields$!: Observable<any[]>;
  fixedIncomeData$!: Observable<any[]>;
  nofixedIncomeData$!: Observable<any[]>;

  constructor(
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore,
    private alertController: AlertController,
    private modalController: ModalController,
    private changeDetectorRef: ChangeDetectorRef
  ) {
    const currentDate = new Date();
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    this.currentMonth = monthNames[currentDate.getMonth()];
  }

  ngOnInit() {

    this.afAuth.authState.subscribe(user => {
      if (user && user.uid) {
        this.userId = user.uid;
        //le-am comentat pt avea nevoie de prea mult project quotas
        //this.createExpensesCategoryCollection();

        this.calculateCategoryTotals().then(categoryTotals => {
          if (categoryTotals) {
            this.categoryTotals = categoryTotals;
            this.detectChanges();
          }
        });
        
        // modificari expenses_category
        this.listenForCategoryChanges();

        //aculta modificari la income:add,edit,delete
        this.listenForIncomeChanges();

        // calcul tot venit luna curenta
        this.calculateIncomeTotals().then(incomeTotals => {
          if (incomeTotals) {
            this.totalFixedIncome = incomeTotals.totalFixedIncome;
            this.totalNofixedIncome = incomeTotals.totalNofixedIncome;
            this.detectChanges();
          }
        });
      }
    });

    this.fetchCurrencyName();

    //pt income
    this.fetchFixedIncomeData();
    this.fetchNoFixedIncomeData();

    this.getExpenseCategoryFields();
    this.getDynamicCategories();

  }

  changeSegment(event: any) {
    this.segment = event.detail.value;
  }

  async createExpensesCategoryCollection() {
    if (!this.userId) return;

    const expensesCategoryData = {
      "Food & Drink": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Transportation": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Housing & Utilities": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Personal Care": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Shopping": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Health Care": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Membership": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
      "Giving": { limit: 0,totalFixed: 0,totalNofixed: 0,fixed: [], nofixed: [] },
    };

    const categories = Object.values(expensesCategoryData);
    this.categoryChunks = this.chunkArray(categories, 3);

    const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);

    try {
        const doc = await expensesCategoryRef.get().toPromise();
        if (doc && doc.exists) {
            console.log('expenses_category collection already exists');
            this.expenseCategoryFields = Object.keys(doc.data() || {});
        } else {
            await expensesCategoryRef.set(expensesCategoryData);
            console.log('expenses_category collection created successfully');
            this.expenseCategoryFields = Object.keys(expensesCategoryData);
        }
    } catch (error) {
        console.error('Error handling expenses_category collection:', error);
    }
  }

  chunkArray(array: any[], size: number): any[] {
    return array.reduce((acc, _, i) => {
      if (i % size === 0) {
        acc.push(array.slice(i, i + size));
      }
      return acc;
    }, []);
  }

  getExpenseCategoryFields() {
    this.categoryFields$ = this.afAuth.authState.pipe(
      switchMap(user => {
        if (user) {
          return this.firestore.collection('expenses_category').doc(user.uid).valueChanges();
        } else {
          return of(null);
        }
      }),
      map((data: any) => {
        if (data) {
          // extragem categoriile din obiectul de date și le salvam în array dinamic
          this.dynamicCategories = Object.keys(data);
          // le diferentiem de cele statice
          this.dynamicCategories = this.dynamicCategories.filter(category => !this.staticCategories.includes(category));
          //console.log('Dynamic Categories:', this.dynamicCategories); 

          // verificam si adaugam campuri lipsa categorii
          this.dynamicCategories.forEach(category => {
            if (!data[category].limit) {
              data[category].limit = 0;
            }
            if (!data[category].totalFixed) {
              data[category].totalFixed = 0;
            }
            if (!data[category].totalNofixed) {
              data[category].totalNofixed = 0;
            }
            if (!data[category].fixed) {
              data[category].fixed = [];
            }
            if (!data[category].nofixed) {
              data[category].nofixed = [];
            }
          });
  
          return this.dynamicCategories;
        } else {
          return [];
        }
      })
    );
  
    this.categoryFields$.subscribe(() => {
      //console.log('Category Totals:', this.categoryTotals);
    });
  }
  
  getDynamicCategories(): string[] {
    return this.dynamicCategories;
  }
  
  async addNewCategory() {
    const prompt = await this.alertController.create({
      header: 'Add New Category',
      inputs: [
        {
          name: 'categoryName',
          type: 'text',
          placeholder: 'Category Name'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Add',
          handler: async (data) => {
            try {
              const categoryName = data.categoryName.trim();
              if (categoryName !== '') {
                const newCategoryData = {
                  [categoryName]: {
                    limit: 0,
                    totalFixed: 0,
                    totalNofixed: 0,
                    fixed: [],
                    nofixed: []
                  }
                };
                const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);
                await expensesCategoryRef.set(newCategoryData, { merge: true });
                console.log('New category added successfully');
  
                // adaugam noua categorie si pt aranjare 
                this.expenseCategoryFields.push(categoryName);
                this.categoryChunks = this.chunkArray(this.expenseCategoryFields, 3);
              } else {
                console.error('Please enter a valid category name');
              }
            } catch (error) {
              console.error('Error adding new category:', error);
            }
          }
        }
      ]
    });
  
    await prompt.present();
  }  
  

  async deleteCategory(categoryName: string) {
    const confirmAlert = await this.alertController.create({
      header: 'Confirm Deletion',
      message: `Are you sure you want to delete the category "${categoryName}"?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          handler: async () => {
            try {
              const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);
              const categoryData = await expensesCategoryRef.get().toPromise();
              if (categoryData && categoryData.exists) {
                let updatedData: any = {}; // initializare gol
                Object.assign(updatedData, categoryData.data()); // copiem datele existente in updatedData
                delete updatedData[categoryName];
                await expensesCategoryRef.set(updatedData);
                //console.log('Category deleted successfully');
                this.expenseCategoryFields = Object.keys(updatedData);
                this.categoryChunks = this.chunkArray(this.expenseCategoryFields, 3);
              } else {
                console.error('Category not found');
              }
            } catch (error) {
              console.error('Error deleting category:', error);
            }
          }
        }
      ]
    });
  
    await confirmAlert.present();
  }
  
  //trimitem id si categorie la modal
  async openModal(category: string) {
    const modal = await this.modalController.create({
      component: ModalExpensesPage,
      componentProps: {
        category: category, 
        userId: this.userId  
      }
    });
    return await modal.present();
  }

  fetchCurrencyName() {
    this.afAuth.authState.subscribe(user => {
      if (user) {
        const userId = this.userId;
        const currencyDocRef = this.firestore.collection('currency').doc(userId);
        currencyDocRef.valueChanges().subscribe((currency: any) => {
          if (currency) {
            this.currencyName = currency.name;
          } else {
            console.error('Currency document not found for user:', userId);
          }
        });
      }
    });
  }

  ///////////// calcula total fiecare categorie
  async calculateCategoryTotals() {
    if (!this.userId) {
      console.error("UserID is not available.");
      return;
    }
  
    const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);
    const doc = await expensesCategoryRef.get().toPromise();
  
    if (doc && doc.exists) {
      const data = doc.data() as ExpenseCategoryData;
  
      //obiect pt stocare categorii si total fixed, nofixed
      const categoryTotals: { [categoryName: string]: { totalFixed: number; totalNofixed: number } } = {};
  
      Object.keys(data).forEach(categoryName => {
        const categoryData = data[categoryName];
  
        // verificam sa fie vaide valori adica numar
        const totalFixed = typeof categoryData.totalFixed === 'number' ? categoryData.totalFixed : 0;
        const totalNofixed = typeof categoryData.totalNofixed === 'number' ? categoryData.totalNofixed : 0;
  
        // daca sunt valide adaugam 
        if (!isNaN(totalFixed) && !isNaN(totalNofixed)) {
          categoryTotals[categoryName] = {
            totalFixed: totalFixed,
            totalNofixed: totalNofixed
          };
        } else {
          console.error("Error: Total is not a number for category:", categoryName);
        }
      });

      return categoryTotals;
    }
  
    return null;
  }
  
  // functie pentru a forta Angular sa detecteze modificarile
  detectChanges() {
    this.changeDetectorRef.detectChanges();
  } 
  
  listenForCategoryChanges() {
    const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);
    
    // ascultam snapshot-urile pentru modificarile colectiei
    expensesCategoryRef.snapshotChanges().subscribe(() => {
      this.calculateCategoryTotals().then(categoryTotals => {
        if (categoryTotals) {
          this.categoryTotals = categoryTotals;
          this.detectChanges();
        }
      });
    });
  }

  listenForIncomeChanges() {
    const incomeCollectionRef = this.firestore.collection('income').doc(this.userId);
    
    // ascultam snapshot-urile pentru modificarile colectiei
    incomeCollectionRef.snapshotChanges().subscribe(() => {
      this.calculateIncomeTotals().then(incomeTotals => {
        if (incomeTotals) {
          this.totalFixedIncome = incomeTotals.totalFixedIncome;
          this.totalNofixedIncome = incomeTotals.totalNofixedIncome;
          this.detectChanges();
        }
      });
    });
  }

  //  INCOME

  fetchFixedIncomeData() {
    this.fixedIncomeData$ = this.afAuth.authState.pipe(
      switchMap(user => {
        if (user) {
          return this.firestore.collection('income').doc(user.uid).valueChanges().pipe(
            map((data: any) => data?.fixed || [])
          );
        } else {
          return [];
        }
      })
    );
  }

  fetchNoFixedIncomeData() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
  
    this.nofixedIncomeData$ = this.afAuth.authState.pipe(
      switchMap(user => {
        if (user) {
          return this.firestore.collection('income').doc(user.uid).valueChanges().pipe(
            map((data: any) => {
              
              const nofixedIncomeData = data?.nofixed || [];
              
              return nofixedIncomeData.filter((income: any) => {
                const incomeDate = new Date(income.date); 
                const incomeMonth = incomeDate.getMonth();
                const incomeYear = incomeDate.getFullYear();
                
                return incomeMonth === currentMonth && incomeYear === currentYear;
              });
            })
          );
        } else {
          return [];
        }
      })
    );
  }

  async addIncome(type: string) {
    const currentDate = new Date().toISOString();
    const prompt = await this.alertController.create({
      header: 'New',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Name',
        },
        {
          name: 'value',
          type: 'text',
          placeholder: 'Value',
        },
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
              if (data && data.name && data.value) {
                const db = firebase.firestore();
                const docRef = db.collection('income').doc(this.userId);
                const doc = await docRef.get();
  
                if (doc.exists) {
                  let incomeArray = doc.data()?.[type] || [];
                  incomeArray.push({ name: data.name, value: data.value, date: currentDate });
                  await docRef.update({ [type]: incomeArray });
                  
                  console.log('Element added successfully!');
                } else {
                  console.error('Document does not exist in Firestore.');
                }
              } else {
                console.error('Incomplete data provided for addition.');
              }
            } catch (error) {
              console.error('Error adding item:', error);
            }
          },
        },
      ],
    });
  
    await prompt.present();
  }

  
  async editIncome(income: any, type: string) {
    const currentDate = new Date().toISOString();
    const prompt = await this.alertController.create({
      header: 'Edit Income',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Name',
          value: income.name,
        },
        {
          name: 'value',
          type: 'text',
          placeholder: 'Value',
          value: income.value,
        },
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
        {
          text: 'Save',
          handler: async (data) => {
            try {
              if (data && data.name && data.value) {
                const db = firebase.firestore();
                const docRef = db.collection('income').doc(this.userId);
                const doc = await docRef.get();
  
                if (doc.exists) {
                  let incomeArray = doc.data()?.[type] || [];
                  const index = incomeArray.findIndex((item: any) => item.name === income.name && item.value === income.value);
                  if (index !== -1) {
                    incomeArray[index] = { name: data.name, value: data.value, date: currentDate };
                    await docRef.update({ [type]: incomeArray });

                    //console.log('Income edited successfully!');
                  } else {
                    console.error('Income not found in the database.');
                  }
                } else {
                  console.error('Document does not exist in Firestore.');
                }
              } else {
                console.error('Incomplete data provided for editing.');
              }
            } catch (error) {
              console.error('Error editing income:', error);
            }
          },
        },
      ],
    });
  
    await prompt.present();
  }
  
  async deleteIncome(income: any, type: string) {
    const confirmationAlert = await this.alertController.create({
      header: 'Confirm Delete',
      message: 'Are you sure you want to delete this income?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
        {
          text: 'Delete',
          cssClass: 'alert-danger',
          handler: async () => {
            try {
              const db = firebase.firestore();
              const docRef = db.collection('income').doc(this.userId);
              const doc = await docRef.get();
  
              if (doc.exists) {
                let incomeArray = doc.data()?.[type] || [];
                incomeArray = incomeArray.filter((item: any) => !(item.name === income.name && item.value === income.value));
                await docRef.update({ [type]: incomeArray });

                //console.log('Element deleted successfully!');
              } else {
                console.error('Document does not exist in Firestore.');
              }
            } catch (error) {
              console.error('Error deleting item:', error);
            }
          },
        },
      ],
    });
  
    await confirmationAlert.present();
  }

async showOptions(income: any, type: string) {
    const alert = await this.alertController.create({
      header: 'Options',
      buttons: [
        {
          text: 'Edit',
          handler: () => {
            this.editIncome(income, type);
          }
        },
        {
          text: 'Delete',
          role: 'destructive',
          handler: () => {
            this.deleteIncome(income, type);
          }
        },
        {
          text: 'Cancel',
          role: 'cancel'
        }
      ]
    });
  
    await alert.present();
  }

  async calculateIncomeTotals() {
    if (!this.userId) {
        console.error("UserID is not available.");
        return null;
    }

    try {
        const incomeCollectionRef = this.firestore.collection('income').doc(this.userId);
        const doc = await incomeCollectionRef.get().toPromise();

        if (doc && doc.exists) {
            const data = doc.data() as { fixed: any[]; nofixed: any[] };

            let totalFixedIncome = 0;
            let totalNofixedIncome = 0;

            // calculam totalul veniturilor fixe pentru toate lunile
            if (data.fixed) {
                totalFixedIncome = data.fixed.reduce((acc, income) => acc + Number(income.value), 0);
            }

            // calculam totalul veniturilor nefixate pentru luna curenta
            const currentDate = new Date();
            const currentMonth = currentDate.getMonth();
            const currentYear = currentDate.getFullYear();
            if (data.nofixed) {
                totalNofixedIncome = data.nofixed
                    .filter(income => {
                        const incomeDate = new Date(income.date);
                        const incomeMonth = incomeDate.getMonth();
                        const incomeYear = incomeDate.getFullYear();
                        return incomeMonth === currentMonth && incomeYear === currentYear;
                    })
                    .reduce((acc, income) => acc + Number(income.value), 0);
            }

            // actualizam noile totaluri
            await incomeCollectionRef.update({
                totalFixedIncome: totalFixedIncome,
                totalNofixedIncome: totalNofixedIncome
            });

            return { totalFixedIncome, totalNofixedIncome };
        } else {
            console.error("Document does not exist in Firestore.");
            return null;
        }
    } catch (error) {
        console.error("Error calculating income totals:", error);
        return null;
    }
}
  
}
