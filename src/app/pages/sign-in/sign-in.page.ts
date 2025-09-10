import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import {AlertController } from '@ionic/angular';

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.page.html',
  styleUrls: ['./sign-in.page.scss'],
})
export class SignInPage implements OnInit {
  email: string = '';
  password: string = '';
  showPassword: boolean = false;

  constructor(private router: Router, 
    private afAuth: AngularFireAuth,
    private alertController: AlertController) { }

  ngOnInit() {
  }

  async signIn() {
    try {
      const { email, password } = this;
  
      await this.afAuth.signInWithEmailAndPassword(email, password);
  
      this.router.navigate(['/tabs/profile']);
    } catch (error: any) {
      console.error(error);
      let errorMessage = 'An error occurred during sign-in. Please try again later.';

      // pt afisare anumite erori
      if (error.code === 'auth/invalid-login-credentials') {
        errorMessage = 'Incorrect credentials. Please check the entered data.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email format. Please check the entered email address.';
      }
  
      await this.presentAlert('Sign-in Error', errorMessage);
    }
  }


  async forgotPassword() {
    try {
      const prompt = await this.alertController.create({
        header: 'Password Reset',
        message: 'Enter your email address to reset your password.',
        inputs: [
          {
            name: 'email',
            type: 'email',
            placeholder: 'Email Address'
          },
        ],
        buttons: [
          {
            text: 'Cancel',
            role: 'cancel',
            handler: () => {
              console.log('Password reset canceled');
            }
          },
          {
            text: 'Send',
            handler: async (data: any) => {
              try {
                await this.afAuth.sendPasswordResetEmail(data.email);
                console.log('Password reset email sent');
                await this.presentAlert('Password Reset Email Sent', 'An email with instructions to reset your password has been sent to your email address.');
              } catch (error) {
                console.error('Error sending password reset email:', error);
                await this.presentAlert('Error', 'An error occurred while sending the password reset email. Please try again later.');
              }
            }
          }
        ]
      });
      await prompt.present();
    } catch (error) {
      console.error('Error displaying password reset prompt:', error);
    }
  }
  

  async presentAlert(header: string, message: string) {
    const alert = await this.alertController.create({
      header: header,
      message: message,
      // mode: 'ios',
      buttons: ['OK']
    });
    await alert.present();
  }
  
}
