import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalExpensesPage } from './modal-expenses.page';

describe('ModalExpensesPage', () => {
  let component: ModalExpensesPage;
  let fixture: ComponentFixture<ModalExpensesPage>;

  beforeEach(async(() => {
    fixture = TestBed.createComponent(ModalExpensesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
