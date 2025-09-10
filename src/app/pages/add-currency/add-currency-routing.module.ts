import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AddCurrencyPage } from './add-currency.page';

const routes: Routes = [
  {
    path: '',
    component: AddCurrencyPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AddCurrencyPageRoutingModule {}
