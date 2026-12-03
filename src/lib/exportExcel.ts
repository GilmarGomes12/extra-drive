import * as XLSX from 'xlsx';
import { FUEL_LABELS } from './calculations';
import type { RefuelSummary, ShiftMetrics, UserSettings } from '../types';

export function exportToExcel(
  shiftMetrics: ShiftMetrics[],
  refuelSummary: RefuelSummary,
  settings: UserSettings,
  periodLabel: string
) {
  let totalKm = 0;
  let totalHours = 0;
  let totalGross = 0;
  let totalFuel = 0;
  let totalExtras = 0;
  let totalMaint = 0;
  let totalCashProfit = 0;
  let totalRealProfit = 0;
  let totalPackages = 0;

  const shiftRows = shiftMetrics.map((m) => {
    const s = m.shift;
    totalKm += m.distanceKm;
    totalHours += m.durationHours;
    totalGross += s.gross_earnings;
    totalFuel += m.estimatedFuelCost;
    totalExtras += m.extraExpenses;
    totalMaint += m.maintenanceCost;
    totalCashProfit += m.cashProfit;
    totalRealProfit += m.realProfit;
    totalPackages += s.packages_count ?? 0;

    return {
      'Data Início': new Date(s.started_at).toLocaleString('pt-BR'),
      'Data Fim': s.ended_at ? new Date(s.ended_at).toLocaleString('pt-BR') : '',
      'Região / Bairro': s.region ?? '',
      'Hodômetro Inicial': s.odometer_start,
      'Hodômetro Final': s.odometer_end ?? '',
      'Km Rodados': Number(m.distanceKm.toFixed(1)),
      'Horas': Number(m.durationHours.toFixed(2)),
      'Pacotes': s.packages_count ?? '',
      'Devolvidos': s.returned_packages ?? 0,
      'Receita Bruta (R$)': Number(s.gross_earnings.toFixed(2)),
      'Combustível Est. (R$)': Number(m.estimatedFuelCost.toFixed(2)),
      'Gastos Avulsos (R$)': Number(m.extraExpenses.toFixed(2)),
      'Desgaste (R$)': Number(m.maintenanceCost.toFixed(2)),
      'Lucro Caixa (R$)': Number(m.cashProfit.toFixed(2)),
      'Lucro Real (R$)': Number(m.realProfit.toFixed(2)),
      'Ganho/Hora (R$/h)': Number(m.netHourlyRate.toFixed(2)),
      'Receita/km (R$)': Number(m.revenuePerKm.toFixed(2)),
      'Custo/km (R$)': Number(m.costPerKm.toFixed(2)),
      'km/L Usado': Number(m.kmPerLiterUsed.toFixed(2)),
      'Observações': s.notes ?? '',
    };
  });

  const refuelRows = refuelSummary.entries.map((item) => ({
    'Data': new Date(item.refuel.refueled_at).toLocaleString('pt-BR'),
    'Hodômetro': item.refuel.odometer,
    'Combustível': FUEL_LABELS[item.refuel.fuel_type],
    'Valor Pago (R$)': Number(item.refuel.total_amount.toFixed(2)),
    'Preço/L (R$)': Number(item.refuel.price_per_liter.toFixed(3)),
    'Litros': Number(item.refuel.liters.toFixed(3)),
    'Tanque Cheio': item.refuel.full_tank ? 'Sim' : 'Não',
    'Consumo Ciclo (km/L)':
      item.kmPerLiter !== null ? Number(item.kmPerLiter.toFixed(2)) : '',
    'Custo/km Ciclo (R$)':
      item.costPerKm !== null ? Number(item.costPerKm.toFixed(3)) : '',
    'Posto': item.refuel.station_name ?? '',
    'Observações': item.refuel.notes ?? '',
  }));

  const summaryRows = [
    { Indicador: 'Veículo', Valor: settings.vehicle_name },
    { Indicador: 'Período Exportado', Valor: periodLabel },
    { Indicador: 'Turnos Concluídos', Valor: shiftMetrics.length },
    { Indicador: 'Total Km Rodados', Valor: Number(totalKm.toFixed(1)) },
    { Indicador: 'Total Horas', Valor: Number(totalHours.toFixed(2)) },
    { Indicador: 'Total Pacotes', Valor: totalPackages },
    {
      Indicador: 'Consumo Real Médio (km/L)',
      Valor: Number(
        (refuelSummary.overallAvgKmPerLiter ?? settings.default_km_per_liter).toFixed(2)
      ),
    },
    { Indicador: 'Receita Bruta (R$)', Valor: Number(totalGross.toFixed(2)) },
    { Indicador: 'Combustível Estimado Turnos (R$)', Valor: Number(totalFuel.toFixed(2)) },
    { Indicador: 'Total Pago em Abastecimentos (R$)', Valor: Number(refuelSummary.totalSpent.toFixed(2)) },
    { Indicador: 'Gastos Avulsos (R$)', Valor: Number(totalExtras.toFixed(2)) },
    { Indicador: 'Provisão Desgaste (R$)', Valor: Number(totalMaint.toFixed(2)) },
    { Indicador: 'Lucro Caixa (R$)', Valor: Number(totalCashProfit.toFixed(2)) },
    { Indicador: 'Lucro Real (R$)', Valor: Number(totalRealProfit.toFixed(2)) },
    {
      Indicador: 'Ganho Real Médio por Hora (R$/h)',
      Valor: totalHours > 0 ? Number((totalRealProfit / totalHours).toFixed(2)) : 0,
    },
    { Indicador: 'Meta de Ganho por Hora (R$/h)', Valor: settings.hourly_goal },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Resumo');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      shiftRows.length > 0 ? shiftRows : [{ Aviso: 'Nenhum turno neste período' }]
    ),
    'Turnos'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      refuelRows.length > 0 ? refuelRows : [{ Aviso: 'Nenhum abastecimento registrado' }]
    ),
    'Abastecimentos'
  );

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `ExtraDrive_${stamp}.xlsx`);
}
