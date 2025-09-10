import { Component, ViewChild, ElementRef} from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { UserService } from '../shared/user.service';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

interface ChartData {
  category: string;
  total: number;
}

interface MonthlyExpenseData {
  month: string;
  total: number;
}

interface PdfTableData{
  category: string;
  fixedamount: any;
  nofixedamount: any;
  totalamount: any;
}

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss']
})
export class Tab1Page {
  @ViewChild('barChart', { static: false }) barChart!: ElementRef;
  @ViewChild('barChart1', { static: false }) barChart1!: ElementRef;
  @ViewChild('pieChart', { static: false }) pieChart!: ElementRef;

  pie: any;
  bars: any;
  bars1: any;

  userId: string = '';
  currentMonth: string;
  currencyName: string = '';
  selectedDate: string;

  monthlyExpenses: MonthlyExpenseData[] = [];
  monthNum!: number;

  tableData: PdfTableData[] = [];
  total!:number;

  constructor(
    private firestore: AngularFirestore,
    private afAuth: AngularFireAuth,
    private userService: UserService 
  ) {
    this.currentMonth = this.userService.monthName();

    this.selectedDate = this.getCurrentMonthYear();
    this.afAuth.authState.subscribe(user => {
      if (user) {
        this.userId = user.uid;
        this.createChart();
        this.fetchExpenses();
        this.fetchCurrencyName();
      }
    });
  }

  private fetchCurrencyName() {
    this.userService.fetchCurrencyName().subscribe(name => {
      this.currencyName = name;
    });
  }

  getCurrentMonthYear(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    this.monthNum = now.getMonth() + 1;
    const year = now.getFullYear();
    return `${year}-${month}`;
  }


  ////creare pieChart - cheltuieli pt fiecare luna, am cheltuieli nofixed
  createChart() {
    if (!this.userId || !this.selectedDate) {
      console.log('UserID sau selectedDate lipsește.');
      return;
    }
    this.firestore.doc<any>(`expenses_category/${this.userId}`).valueChanges().subscribe({
      next: (data: any | undefined) => {
        if (data) {
          //console.log('Date de la Firestore:', data);
          this.processChartData(data);
        } else {
          console.log('Nu s-au găsit date în Firestore.');
        }
      },
      error: (error: any) => {
        console.error('Eroare la obținerea datelor din Firestore:', error);
      },
      complete: () => {
        console.log('Obținerea datelor din Firestore s-a încheiat.');
      }
    });    
  }

  processChartData(data: any) {
    const selectedMonth = new Date(this.selectedDate).getMonth(); 
    const selectedYear = new Date(this.selectedDate).getFullYear(); 
  
    const chartData: ChartData[] = [];
  
    for (const category in data) {
      if (Object.prototype.hasOwnProperty.call(data, category)) {
        const nofixedArray = data[category]['nofixed']; 

        const filteredExpenses = nofixedArray.filter((expense: any) => {
          const expenseDate = new Date(expense.date);
          return expenseDate.getMonth() === selectedMonth && expenseDate.getFullYear() === selectedYear;
        });
        //suma cheltuieli
        const totalExpense = filteredExpenses.reduce((acc: number, expense: any) => acc + parseFloat(expense.value), 0);
        //adaugam suma si categorii in chartData
        chartData.push({ category, total: totalExpense });
      }
    }
  
    //console.log('Datele procesate pentru grafic:', chartData);
    this.generatePieChart(chartData);
  }
  
  generatePieChart(chartData: any[]) {
    if (this.pie) {
      this.pie.destroy();
    }
  
    const colors = [
      'rgb(26, 182, 255)',
      'rgb(61, 194, 255)',
      'rgb(77, 198, 255)',
      'rgb(102, 207, 255)',
      'rgb(128, 215, 255)',
      'rgb(153, 223, 255)',
      'rgb(179, 231, 255)',
      'rgb(204, 239, 255)',
      'rgb(230, 247, 255)',
    ];
  
    this.pie = new Chart(this.pieChart.nativeElement, {
      type: 'pie',
      data: {
        labels: chartData.map(entry => entry.category),
        datasets: [{
          label: 'Amount Spent per Category',
          data: chartData.map(entry => entry.total),
          backgroundColor: colors,
          borderColor: 'white',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 15
            }
          }
        }
      }
    });
  }



  ////bar chart

  fetchExpenses() {
    if (!this.userId) {
      console.log('UserID lipsește.');
      return;
    }
    this.firestore.doc<any>(`expenses_category/${this.userId}`).valueChanges().subscribe({
      next: (data: any | undefined) => {
        if (data) {
          //console.log('Date de la Firestore:', data);
          this.processExpenses(data);
        } else {
          //console.log('Nu s-au găsit date în Firestore.');
        }
      }
    });
  }
  
  processExpenses(data: any) {
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth();
      const currentYear = currentDate.getFullYear();
    
      const chartData: ChartData[] = [];//barChart
      const chartData1: ChartData[] = [];//barChart1
    
      for (const category in data) {
        if (Object.prototype.hasOwnProperty.call(data, category)) {
          const nofixedArray = data[category]['nofixed']; 
          const fixedArray = data[category]['fixed'];
    
          const filteredNoFixedExpenses = nofixedArray.filter((expense: any) => {
            const expenseDate = new Date(expense.date);
            return expenseDate.getFullYear() === currentYear;
          });

          const filteredFixedExpenses = fixedArray.filter((expense: any) => {
            const expenseDate = new Date(expense.date);
            return expenseDate.getFullYear() === currentYear;
          });

          //luna curenta
          const filteredNoFixedExpensesMonth = nofixedArray.filter((expense: any) => {
            const expenseDate = new Date(expense.date);
            return (expenseDate.getFullYear() === currentYear) && (expenseDate.getMonth() === currentMonth);
          });

          //sume
          const totalNofixedExpense = filteredNoFixedExpenses.reduce((acc: number, expense: any) => acc + parseFloat(expense.value), 0);
          const totalFixedExpense = filteredFixedExpenses.reduce((acc: number, expense: any) => acc + parseFloat(expense.value), 0);
    
          const totalNofixedExpenseMonth = filteredNoFixedExpensesMonth.reduce((acc: number, expense: any) => acc + parseFloat(expense.value), 0);
          
          // adaugam categorii si sume in chartData si chartData1
          chartData.push({ category, total: totalNofixedExpense +  (totalFixedExpense * this.monthNum)});
          chartData1.push({ category, total: totalFixedExpense});
          this.tableData.push({ category, fixedamount: totalFixedExpense, nofixedamount: totalNofixedExpenseMonth, totalamount: totalNofixedExpenseMonth + totalFixedExpense});
          this.total = this.total + totalNofixedExpense + totalFixedExpense;
        }
      }
    
    //  console.log('Datele procesate pentru grafic:', chartData);

    ////bar chart => Expenses per Year (fixed + nofixed)
    this.generateBarChart(chartData,'Amount Spent in this Year',this.barChart, this.bars);
    ////bar chart1 => Expenses per Month (fixed)
    this.generateBarChart(chartData1,'Fixed Amount Spent per Month',this.barChart1, this.bars1); 
  }
    
  generateBarChart(chartData: any[], text: string, charttype: ElementRef, bar: any) {
    if (bar) {
      bar.destroy();
    }

    bar = new Chart(charttype.nativeElement, {
      type: 'bar',
      data: {
        labels: chartData.map(entry => entry.category),
        datasets: [{
          label: text,
          data: chartData.map(entry => entry.total),
          backgroundColor: 'rgb(61, 194, 255)',
          borderColor: 'rgb(61, 194, 255)',
          borderWidth: 1
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  
  ////PDF EXPORT
  public savePDF(): void {
    if (!this.tableData || this.tableData.length === 0) {
      console.error('Nu există date pentru tabelul PDF.');
      return;
    }
  
    // console.log('Currency:',this.currencyName);
    // console.log('Datele procesate:', this.tableData);
  
    const doc = new jsPDF();
  
    doc.text('\n'+ this.currentMonth +' Expenses report', 10, 10);
    doc.text('\n', 10, 20);
  
    const columns: string[] = ['Category', 'Fixed Amount', 'Nofixed Amount', 'Total Amount'];
    const rows: any[][] = [];

    let totalFixedAmount = 0;
    let totalNofixedAmount = 0;
    let totalAmount = 0;

    this.tableData.forEach(entry => {
      const row: any[] = [];
      row.push(entry.category);
      row.push(entry.fixedamount + ' ' + this.currencyName);
      row.push(entry.nofixedamount + ' ' + this.currencyName);
      row.push(entry.totalamount + ' ' + this.currencyName);
      rows.push(row);

      totalFixedAmount += entry.fixedamount;
      totalNofixedAmount += entry.nofixedamount;
      totalAmount += entry.totalamount;
    });

    const totalRow: any[] = ['Total', totalFixedAmount + ' ' + this.currencyName, totalNofixedAmount + ' ' + this.currencyName, totalAmount + ' ' + this.currencyName];
    rows.push(totalRow);

    const tableStartY = 25;
    (doc as any).autoTable({
      startY: tableStartY,
      head: [columns],
      body: rows
    });
  
    //doc.save('monthly_report.pdf');
    doc.save(this.currentMonth + '_report.pdf');
  }

}