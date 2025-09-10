import { Component, OnInit } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore, AngularFirestoreCollection } from '@angular/fire/compat/firestore';
import { NavController, AlertController } from '@ionic/angular';

interface User {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.page.html',
  styleUrls: ['./sign-up.page.scss'],
})
export class SignUpPage implements OnInit {

  firstName: string = '';
  lastName: string = '';
  email: string = '';
  password: string = '';
  repeatPassword: string = '';
  showPassword: boolean = false;
  usersCollection: AngularFirestoreCollection<User>;

  constructor(
    private auth: AngularFireAuth,
    private firestore: AngularFirestore,
    private navCtrl: NavController,
    private alertController: AlertController
  ) {
    this.usersCollection = firestore.collection<User>('users');
  }

  ngOnInit() {}

  signUp() {
    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim() || !this.password.trim() || !this.repeatPassword.trim()) {
      this.presentAlert('Error', 'Not all data has been entered.');
      return;
    }

    if (this.password !== this.repeatPassword) {
      this.presentAlert('Error', 'Passwords do not match.');
      return;
    }

    if (!this.isPasswordValid(this.password)) {
      this.presentAlert('Error', 'The password does not meet security criteria.');
      return;
    }

    this.checkExistingUser(this.email)
      .then((userExists: boolean) => {
        if (userExists) {
          throw new Error('A user with the same email address already exists.');
        }
        return this.auth.createUserWithEmailAndPassword(this.email, this.password);
      })
      .then((userCredential) => {
        let userId: string;
        if (userCredential && userCredential.user) {
          userId = userCredential.user.uid;
        } else {
          throw new Error('User credentials are missing or null.');
        }
        return this.firestore.collection('users').doc(userId).set({
          firstName: this.firstName,
          lastName: this.lastName,
          email: this.email,
        });
      })
      .then(() => {
        this.navCtrl.navigateRoot('/add-currency');
      })
      .catch((error: any) => {
        console.error(error);
        const errorMessage = error.message ? error.message : 'An error occurred during registration. Please try again later.';
        this.presentAlert('Error', errorMessage);
      });
  }

  checkExistingUser(email: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      this.usersCollection.ref
        .where('email', '==', email)
        .get()
        .then((querySnapshot) => {
          resolve(!querySnapshot.empty);
        })
        .catch((error) => {
          console.error('Error checking existing user:', error);
          reject(error);
        });
    });
  }

  isPasswordValid(password: string): boolean {
    if (password.length < 8) {
      return false;
    }
    if (!/\d/.test(password)) {
      return false;
    }
    if (!/[A-Z]/.test(password)) {
      return false;
    }
    if (!/[@$!%*?&._-]/.test(password)) {
      return false;
    }
    return true;
  }

  async presentAlert(header: string, message: string) {
    const alert = await this.alertController.create({
      header: header,
      message: message,
      buttons: ['OK']
    });
    await alert.present();
  }
}
