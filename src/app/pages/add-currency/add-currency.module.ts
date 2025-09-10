import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { AddCurrencyPageRoutingModule } from './add-currency-routing.module';

import { AddCurrencyPage } from './add-currency.page';
import { HttpClientModule } from '@angular/common/http';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    AddCurrencyPageRoutingModule,
    HttpClientModule,
  ],
  declarations: [AddCurrencyPage]
})
export class AddCurrencyPageModule {}
