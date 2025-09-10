import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalExpensesPageRoutingModule } from './modal-expenses-routing.module';

import { ModalExpensesPage } from './modal-expenses.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ModalExpensesPageRoutingModule
  ],
  declarations: [ModalExpensesPage]
})
export class ModalExpensesPageModule {}
