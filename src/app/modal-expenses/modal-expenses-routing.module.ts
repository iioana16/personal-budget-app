import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalExpensesPage } from './modal-expenses.page';

const routes: Routes = [
  {
    path: '',
    component: ModalExpensesPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalExpensesPageRoutingModule {}
