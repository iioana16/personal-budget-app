import { Component, OnInit, OnDestroy } from '@angular/core';
import { ModalController, NavParams, AlertController } from '@ionic/angular';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { formatDate } from '@angular/common';
import { Subscription } from 'rxjs';

interface ExpenseItem {
  name: string;
  value: string;
  date: string;
}

interface CategoryData {
  [category: string]: {
    fixed: ExpenseItem[];
    nofixed: ExpenseItem[];
  };
}

@Component({
  selector: 'app-modal-expenses',
  templateUrl: './modal-expenses.page.html',
  styleUrls: ['./modal-expenses.page.scss'],
})
export class ModalExpensesPage implements OnInit, OnDestroy {
  currencyName: string = '';
  category: string = '';
  userId: string = '';
  currentMonth: string = ''; //an-luna
  nofixedItems: ExpenseItem[] = [];
  fixedItems: ExpenseItem[] = [];
  private dataSubscription: Subscription = new Subscription();
  /////
  totalFixedValue: number = 0;
  totalNoFixedValue: number = 0;
  
  categoryLimit: number | undefined;

  constructor(
    private modalController: ModalController,
    private navParams: NavParams,
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore,
    private alertController: AlertController,
  ) { }

  ngOnInit() {
    this.category = this.navParams.get('category') || '';
    this.userId = this.navParams.get('userId') || '';

    this.listenForDataChanges();
    this.fetchCurrencyName();
    this.fetchCategoryLimit();

    // calculul sumei cheltuielilor fixe si actualizarea valorii din db
    this.calculateTotalFixedValue().then((total) => {
      this.totalFixedValue = total;
    }).catch((error) => {
      console.error('Error calculating total fixed value:', error);
    });

    // calculul sumei cheltuielilor nofixed din luna curenta si actualizarea valorii din bd
    this.calculateTotalNoFixedValue().then((total) => {
      this.totalNoFixedValue = total;
    }).catch((error) => {
      console.error('Error calculating total nofixed value:', error);
    });

  }

  ngOnDestroy() {
    if (this.dataSubscription) {
      this.dataSubscription.unsubscribe();
    }
  }

  dismissModal() {
    this.modalController.dismiss();
  }

  getCurrentMonth() {
    const currentDate = new Date();
    this.currentMonth = formatDate(currentDate, 'yyyy-MM', 'en-US');
  }

  fetchCurrencyName() {
    this.afAuth.authState.subscribe(user => {
      if (user) {
        const userId = user.uid;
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

  async displayFixedData(categoryData: CategoryData): Promise<ExpenseItem[]> {
    try {
      if ('fixed' in categoryData && categoryData['fixed'] instanceof Array) {
        return categoryData['fixed'];
      }
      return [];
    } catch (error) {
      console.error('Error displaying fixed data:', error);
      return [];
    }
  }
  
  async displayNoFixedData(categoryData: CategoryData): Promise<ExpenseItem[]> {
    try {
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth(); 
      const currentYear = currentDate.getFullYear();
  
      if ('nofixed' in categoryData && categoryData['nofixed'] instanceof Array) {
        return categoryData['nofixed'].filter((item: ExpenseItem) => {
          const itemDate = new Date(item.date);
          const itemMonth = itemDate.getMonth();
          const itemYear = itemDate.getFullYear(); 
          return itemMonth === currentMonth && itemYear === currentYear; 
        });
      }
      return [];
    } catch (error) {
      console.error('Error displaying nofixed data:', error);
      return [];
    }
  }  
  
  listenForDataChanges() {
    if (this.userId && this.category) {
      const expensesCategoryRef = this.firestore.collection('expenses_category').doc(this.userId);
      this.dataSubscription = expensesCategoryRef.valueChanges().subscribe((doc: any) => {
        if (doc && doc[this.category]) {
          const categoryData = doc[this.category] as CategoryData;
          this.displayFixedData(categoryData).then(fixedItems => {
            this.fixedItems = fixedItems;
          });
          this.displayNoFixedData(categoryData).then(nofixedItems => {
            this.nofixedItems = nofixedItems;
            
            //this.updateTotalNoFixedValue();
          });
        } else {
          console.error('Category data not found.');
        }
      });
    } else {
      console.error('User ID or category not available.');
    }
  }

  async addNewItem(type: string) {
    const prompt = await this.alertController.create({
      header: 'New',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Name'
        },
        {
          name: 'value',
          type: 'text',
          placeholder: 'Value'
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
              if (data && data.name && data.value) {
                const userId = this.userId;
                if (!userId) {
                  console.error('User ID is not available.');
                  return;
                }
  
                const category = this.category;
                const expensesCategoryRef = this.firestore.collection('expenses_category').doc(userId);
  
                const doc = await expensesCategoryRef.get().toPromise();
  
                if (doc && doc.exists && doc.data()) {
                  const categoryData = doc.data() as CategoryData;
  
                  if (categoryData && categoryData[category]) {

                    const categoryObject = categoryData[category];
                    const itemsArray = type === 'fixed' ? categoryObject.fixed : categoryObject.nofixed;
                    const newItem = { name: data.name, value: data.value, date: new Date().toISOString() };
                    await expensesCategoryRef.update({ [category]: { ...categoryObject, [type]: [...itemsArray, newItem] } });
                    console.log('Element added successfully!');
  
                    // update pt aranjare
                    await expensesCategoryRef.update({ [category]: { ...categoryData[category], [type]: [...itemsArray, newItem] } });
  
                    // actualizam sume in bd
                    const totalFixedValue = await this.calculateTotalFixedValue();
                    const totalNoFixedValue = await this.calculateTotalNoFixedValue();
                    await expensesCategoryRef.update({ [category]: { ...categoryData[category], [type]: [...itemsArray, newItem], totalFixed: totalFixedValue, totalNofixed: totalNoFixedValue } });
  
                    this.updateTotalFixedValue();
                    this.updateTotalNoFixedValue();
  
                    // verificam daca s-a trecut limita max
                    if (type === 'nofixed' && this.categoryLimit !== undefined && this.categoryLimit !== 0 && this.totalNoFixedValue + parseFloat(data.value) > this.categoryLimit) {
                        const alert = await this.alertController.create({
                        header: 'Alert',
                        message: `You have exceeded the category limit of ${this.categoryLimit}  ${this.currencyName}.`,
                        buttons: ['OK']
                      });
                      await alert.present();
                    }
                  } else {
                    console.error('Category does not exist.');
                  }
                } else {
                  console.error('Document does not exist.');
                }
              } else {
                console.error('Incomplete data provided for addition.');
              }
            } catch (error) {
              console.error('Error adding item:', error);
            }
          }
        }
      ]
    });
  
    await prompt.present();
  }  
  
  async deleteItem(item: ExpenseItem, type: string) {
    const alert = await this.alertController.create({
      header: 'Delete Confirmation',
      message: `Do you want to delete "${item.name}"?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        }, {
          text: 'Delete',
          handler: async () => {
            try {
              const userId = this.userId;
              if (!userId) {
                console.error('User ID is not available.');
                return;
              }

              const category = this.category;
              if (!category) {
                console.error('Category is not available.');
                return;
              }

              const db = firebase.firestore();
              const docRef = db.collection('expenses_category').doc(userId);
              const doc = await docRef.get();

              if (doc.exists) {
                const categoryData = doc.data() as CategoryData;
                
                if (type !== 'fixed' && type !== 'nofixed') {
                  console.error('Invalid item type.');
                  return;
                }
                
                const itemsArray = categoryData[category][type as keyof CategoryData[typeof category]] || [];
                const updatedItemsArray = itemsArray.filter((itemData: any) => itemData.name !== item.name || itemData.value !== item.value || itemData.date !== item.date);
                await docRef.update({ [category]: { ...categoryData[category], [type]: updatedItemsArray } });
                //console.log('Deletion successful.');

                // update
                await docRef.update({ [category]: { ...categoryData[category], [type]: updatedItemsArray } });
                console.log('Deletion successful.');

                // sume in bd
                const totalFixedValue = await this.calculateTotalFixedValue();
                const totalNoFixedValue = await this.calculateTotalNoFixedValue();
                await docRef.update({ [category]: { ...categoryData[category], [type]: updatedItemsArray, totalFixed: totalFixedValue, totalNofixed: totalNoFixedValue } });

                this.updateTotalFixedValue();
                this.updateTotalNoFixedValue();
              } else {
                console.error('Document does not exist.');
              }
            } catch (error) {
              console.error('Error deleting item:', error);
            }
          }
        }
      ]
    });

    await alert.present();
  }


  async editItem(item: ExpenseItem, type: string) {
    const prompt = await this.alertController.create({
      header: 'Edit',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Name',
          value: item.name
        },
        {
          name: 'value',
          type: 'text',
          placeholder: 'Value',
          value: item.value
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Save',
          handler: async (data) => {
            try {
              if (data && data.name && data.value) {
                const userId = this.userId;
                if (!userId) {
                  console.error('User ID is not available.');
                  return;
                }

                const category = this.category;
                if (!category) {
                  console.error('Category is not available.');
                  return;
                }

                const db = firebase.firestore();
                const docRef = db.collection('expenses_category').doc(userId);
                const doc = await docRef.get();

                if (doc.exists) {
                  const categoryData = doc.data() as CategoryData;
                  
                  if (type !== 'fixed' && type !== 'nofixed') {
                    console.error('Invalid item type.');
                    return;
                  }
                  // Folosim indexarea dinamică a obiectelor TypeScript
                  let itemsArray = categoryData[category][type as keyof CategoryData[typeof category]] || [];
                  const index = itemsArray.findIndex((itemData: any) => itemData.name === item.name && itemData.value === item.value && itemData.date === item.date);
                  if (index !== -1) {
                    itemsArray[index] = { ...itemsArray[index], name: data.name, value: data.value };
                    await docRef.update({ [category]: { ...categoryData[category], [type]: itemsArray } });
                    console.log('Edit successful!');

                    const updatedItemsArray = itemsArray.filter((itemData: any) => itemData.name !== item.name || itemData.value !== item.value || itemData.date !== item.date);

                    // update
                    await docRef.update({ [category]: { ...categoryData[category], [type]: itemsArray } });

                    // sume
                    const totalFixedValue = await this.calculateTotalFixedValue();
                    const totalNoFixedValue = await this.calculateTotalNoFixedValue();
                    await docRef.update({ [category]: { ...categoryData[category], [type]: itemsArray, totalFixed: totalFixedValue, totalNofixed: totalNoFixedValue } });
                    
                    this.updateTotalFixedValue();
                    this.updateTotalNoFixedValue();

                    // verificam daca a trecut limita max
                    if (type === 'nofixed' && this.categoryLimit !== undefined && this.categoryLimit !== 0 && this.totalNoFixedValue + parseFloat(data.value) > this.categoryLimit) 
                    {
                        const alert = await this.alertController.create({
                        header: 'Alert',
                        message: `You have exceeded the category limit of ${this.categoryLimit}  ${this.currencyName}.`,
                        buttons: ['OK']
                      });
                      await alert.present();
                    }
                    
                  } else {
                    console.error('Item not found in array.');
                  }
                } else {
                  console.error('Document does not exist.');
                }
              } else {
                console.error('Incomplete data provided for editing.');
              }
            } catch (error) {
              console.error('Error editing item:', error);
            }
          }
        }
      ]
    });

    await prompt.present();
  }

  //pt sume

  async calculateTotalFixedValue(){
    try {
      let totalValue = 0;
      const userId = this.userId;
      if (!userId) {
        console.error('User ID is not available.');
        return totalValue;
      }
  
      const category = this.category;
      if (!category) {
        console.error('Category is not available.');
        return totalValue;
      }
  
      const expensesCategoryRef = this.firestore.collection('expenses_category').doc(userId);
      const doc = await expensesCategoryRef.get().toPromise();
  
      if (doc && doc.exists && doc.data()) {
        const categoryData = doc.data() as CategoryData;
        if (categoryData && categoryData[category] && categoryData[category].fixed) {
          const fixedItems = categoryData[category].fixed;
          totalValue = fixedItems.reduce((acc: number, item: ExpenseItem) => acc + parseFloat(item.value), 0); // Convertirea în număr
        } else {
          console.error('Category or fixed array does not exist.');
        }
      } else {
        console.error('Document does not exist.');
      }
  
      return totalValue;
    } catch (error) {
      console.error('Error calculating total fixed value:', error);
      return 0;
    }
  }
  
  async calculateTotalNoFixedValue(): Promise<number> {
    try {
      let totalValue = 0;
      const userId = this.userId;
      if (!userId) {
        console.error('User ID is not available.');
        return totalValue;
      }
  
      const category = this.category;
      if (!category) {
        console.error('Category is not available.');
        return totalValue;
      }
  
      const expensesCategoryRef = this.firestore.collection('expenses_category').doc(userId);
      const doc = await expensesCategoryRef.get().toPromise();
  
      if (doc && doc.exists && doc.data()) {
        const categoryData = doc.data() as CategoryData;
        if (categoryData && categoryData[category] && categoryData[category].nofixed) {
          const nofixedItems = categoryData[category].nofixed.filter((item: ExpenseItem) => {
            const itemDate = new Date(item.date);
            const currentDate = new Date();
            return itemDate.getMonth() === currentDate.getMonth() && itemDate.getFullYear() === currentDate.getFullYear();
          });
          totalValue = nofixedItems.reduce((acc: number, item: ExpenseItem) => acc + parseFloat(item.value), 0); // Convertirea în număr
        } else {
          console.error('Category or nofixed array does not exist.');
        }
      } else {
        console.error('Document does not exist.');
      }
  
      return totalValue;
    } catch (error) {
      console.error('Error calculating total nofixed value:', error);
      return 0;
    }
  }

  async updateTotalFixedValue() {
    this.totalFixedValue = this.fixedItems.reduce((acc, item) => acc + parseFloat(item.value), 0);
  }
  
  async updateTotalNoFixedValue() {
    try {
      const totalValue = await this.calculateTotalNoFixedValue(); 
      const userId = this.userId;
      if (!userId) {
        console.error('User ID is not available.');
        return;
      }
  
      const category = this.category;
      if (!category) {
        console.error('Category is not available.');
        return;
      }
  
      const expensesCategoryRef = this.firestore.collection('expenses_category').doc(userId);
      const doc = await expensesCategoryRef.get().toPromise();
  
      if (doc && doc.exists && doc.data()) {
        const categoryData = doc.data() as CategoryData;
        if (categoryData && categoryData[category]) {
          await expensesCategoryRef.update({ [category]: { ...categoryData[category], totalNofixed: totalValue } });
          //console.log('TotalNofixed updated successfully.');
        } else {
          console.error('Category data not found.');
        }
      } else {
        console.error('Document does not exist.');
      }
    } catch (error) {
      console.error('Error updating totalNofixed value:', error);
    }
  }
  
  //pentru limita
  async addLimit() {
    const alert = await this.alertController.create({
        header: 'Add Limit',
        message: `Set the limit for category "${this.category}"`,
        inputs: [
            {
                name: 'limit',
                type: 'number',
                placeholder: 'Limit'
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
                        if (data && data.limit) {
                            const limit = parseFloat(data.limit);
                            if (!isNaN(limit)) {
                                await this.updateCategoryLimit(this.category, limit);
                                this.categoryLimit = limit; // Actualizarea valorii în componentă
                                //console.log('Limit added successfully:', limit);
                            } else {
                                console.error('Invalid limit provided.');
                            }
                        } else {
                            console.error('Invalid limit provided.');
                        }
                    } catch (error) {
                        console.error('Error adding limit:', error);
                    }
                }
            }
        ]
    });

    await alert.present();
  }

  
  async editLimit() {
    const alert = await this.alertController.create({
        header: 'Edit Limit',
        message: `Update the limit for category "${this.category}"`,
        inputs: [
            {
                name: 'limit',
                type: 'number',
                placeholder: 'New Limit'
            }
        ],
        buttons: [
            {
                text: 'Cancel',
                role: 'cancel'
            },
            {
                text: 'Save',
                handler: async (data) => {
                    try {
                        if (data && data.limit) {
                            const limit = parseFloat(data.limit);
                            if (!isNaN(limit)) {
                              await this.updateCategoryLimit(this.category, limit);
                              this.categoryLimit = limit; 
                              //console.log('Limit updated successfully:', limit);
                            } else {
                                console.error('Invalid limit provided.');
                            }
                        } else {
                            console.error('Invalid limit provided.');
                        }
                    } catch (error) {
                        console.error('Error updating limit:', error);
                    }
                }
            }
        ]
    });

    await alert.present();
  }

  async deleteLimit() {
      const alert = await this.alertController.create({
          header: 'Delete Limit',
          message: `Are you sure you want to delete the limit for category "${this.category}"?`,
          buttons: [
              {
                  text: 'Cancel',
                  role: 'cancel'
              },
              {
                  text: 'Delete',
                  handler: async () => {
                      try {
                        await this.updateCategoryLimit(this.category, 0); //sterge, ii dau 0
                        this.categoryLimit = 0; 
                        //console.log('Limit deleted successfully.');
                      } catch (error) {
                          console.error('Error deleting limit:', error);
                      }
                  }
              }
          ]
      });
      await alert.present();
    }

  async updateCategoryLimit(categoryKey: string, limit: number) {
    try {
      const userId = this.userId;
      if (!userId) {
        console.error('User ID is not available.');
        return;
      }
  
      const expensesCategoryRef = this.firestore.collection('expenses_category').doc(userId);
      const doc = await expensesCategoryRef.get().toPromise();
  
      if (doc && doc.exists && doc.data()) {
        const categoryData = doc.data() as CategoryData;
        if (categoryData && categoryData[categoryKey]) {
          await expensesCategoryRef.update({ [categoryKey]: { ...categoryData[categoryKey], limit: limit } });
          //console.log('Limit added successfully.');
        } else {
          console.error('Category data not found.');
        }
      } else {
        console.error('Document does not exist.');
      }
    } catch (error) {
      console.error('Error updating category limit:', error);
    }
  }  

 
  async fetchCategoryLimit() {
    try {
        const userId = this.userId;
        if (!userId) {
            console.error('User ID is not available.');
            return;
        }

        const expensesCategoryRef = this.firestore.collection('expenses_category').doc(userId);
        const doc = await expensesCategoryRef.get().toPromise();

        if (doc && doc.exists && doc.data()) {
            const categoryData = doc.data() as CategoryData;
            if (categoryData && categoryData[this.category]) {
                const category = categoryData[this.category];
                if ('limit' in category) {
                    const limitValue = category['limit'];
                    if (typeof limitValue === 'number') {
                        this.categoryLimit = limitValue;
                    } else {
                        console.error('Invalid limit value:', limitValue);
                    }
                } else {
                    console.error('Limit not found for category:', this.category);
                }
            } else {
                console.error('Category data not found.');
            }
        } else {
            console.error('Document does not exist.');
        }
    } catch (error) {
        console.error('Error fetching category limit:', error);
    }
}


}