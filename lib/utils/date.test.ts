import { describe, it, expect } from 'vitest';
import {
  formaterDatoForBackend,
  formaterDatoMedDagOgMånedIBokstaver,
  formaterDatoMedMånedIBokstaver,
  formaterDatoMedTidspunktForFrontend,
  formaterDatoMedÅrForFrontend,
  formaterDatoUtenÅrForFrontend,
  formaterFullDatoMedDagOgMåndedIBokstaver,
  fullDag,
  hentUkeNummerForPeriode,
  parseDatoFraDatePicker,
  sorterEtterNyesteDatoString,
  stringToDate,
} from 'lib/utils/date';
import { addWeeks, getISOWeek, parseISO } from 'date-fns';

describe('dato formatering', () => {
  const formatters = [
    { formatter: formaterDatoMedÅrForFrontend, expected: '16.11.2026' },
    { formatter: formaterDatoUtenÅrForFrontend, expected: '16.11.' },
    { formatter: formaterDatoMedMånedIBokstaver, expected: '16. november' },
    { formatter: formaterDatoMedTidspunktForFrontend, expected: '16.11.2026 00:00' },
    { formatter: formaterFullDatoMedDagOgMåndedIBokstaver, expected: 'mandag 16. november 2026' },
    { formatter: formaterDatoMedDagOgMånedIBokstaver, expected: 'mandag 16. november' },
    { formatter: fullDag, expected: 'mandag' },
  ];

  it.each(formatters)('$formatter.name beholder korrekt dato', ({ formatter, expected }) => {
    expect(formatter('2026-11-16')).toBe(expected);
    expect(formatter(new Date(2026, 10, 16))).toBe(expected);
  });

  it.each(formatters)('$formatter.name fjerner ikke timestamp-informasjon', ({ formatter }) => {
    for (const timestamp of ['2026-11-16T00:30:00Z', '2026-11-16T00:30:00+01:00', '2026-11-16T00:30:00']) {
      expect(formatter(timestamp)).toBe(formatter(new Date(timestamp)));
    }
  });

  it('takler tom input', () => {
    expect(formaterDatoMedÅrForFrontend()).toBe('');
    expect(formaterDatoMedÅrForFrontend('')).toBe('');
  });
});

describe('formaterDatoForBackend', () => {
  it('skal returnere dato på korrekt format', () => {
    const date = new Date('March 21, 2024');
    const formatertDato = formaterDatoForBackend(date);
    expect(formatertDato).toEqual('2024-03-21');
  });

  it('skal returnere dato på korrekt format med tidspunkt', () => {
    const date = new Date('March 21, 2024 12:23:00');
    const formatertDato = formaterDatoForBackend(date);
    expect(formatertDato).toEqual('2024-03-21');
  });
});

describe('sorterEtterNyesteDato', () => {
  const datoer = ['2024-04-30', '2024-05-02', '2024-05-03'];
  it('skal sortere korrekt', () => {
    const sorterteDatoer = datoer.sort(sorterEtterNyesteDatoString);
    expect(sorterteDatoer).toEqual(['2024-05-03', '2024-05-02', '2024-04-30']);
  });
});

describe('stringToDate', () => {
  it('konverterer en string på formatet yyyy-MM-dd til en dato', () => {
    const resultat = stringToDate('2024-02-02');
    expect(resultat).toBeInstanceOf(Date);
    expect(resultat?.getFullYear()).toEqual(2024);
    expect(resultat?.getMonth()).toEqual(1);
    expect(resultat?.getDate()).toEqual(2);
  });

  it('returnerer undefined hvis det er en ugyldig dato', () => {
    const resultat = stringToDate('20204-02');
    expect(resultat).toBeUndefined();
  });

  it('konverterer en string med gitt format til en dato', () => {
    const resultat = stringToDate('02.02.2024', 'dd.MM.yyyy');
    expect(resultat).toBeInstanceOf(Date);
    expect(resultat?.getFullYear()).toEqual(2024);
    expect(resultat?.getMonth()).toEqual(1);
    expect(resultat?.getDate()).toEqual(2);
  });
});

describe('parseDateFraDatePicker', () => {
  it('gir en dato tilbake når den får en dato inn', () => {
    const result = parseDatoFraDatePicker(new Date());
    expect(result).toBeInstanceOf(Date);
  });

  it('gir en dato tilbake når input-string er en gyldig dato', () => {
    const result = parseDatoFraDatePicker('12.02.2022');
    expect(result).toBeInstanceOf(Date);
  });

  it('gir undefined tilbake når input er undefined', () => {
    const result = parseDatoFraDatePicker(undefined);
    expect(result).toBeUndefined();
  });

  it('gir undefined tilbake når string-input ikke er en gyldig dato', () => {
    const result = parseDatoFraDatePicker('20238-92');
    expect(result).toBeUndefined();
  });
});

describe('hentUkenummerForPeriode', () => {
  it('finner ukenummer for to datoer i forskjellige uker', () => {
    const iDag = new Date();
    const enDagINesteUke = addWeeks(iDag, 1);
    const res = hentUkeNummerForPeriode(iDag, enDagINesteUke);
    expect(res).toEqual(`${getISOWeek(iDag)} og ${getISOWeek(enDagINesteUke)}`);
  });

  it('gir kun ett ukenummer tilbake dersom begge datoer er innenfor samme uke', () => {
    const mandag = parseISO('2025-05-19');
    const søndag = parseISO('2025-05-25');
    const res = hentUkeNummerForPeriode(mandag, søndag);
    expect(res).toEqual(getISOWeek(mandag).toString());
    expect(res).toEqual(getISOWeek(søndag).toString());
  });

  it('tåler at en periode går over et årsskifte', () => {
    const periodestart = parseISO('2024-12-24');
    const periodeslutt = parseISO('2025-01-05');
    const res = hentUkeNummerForPeriode(periodestart, periodeslutt);
    expect(res).toEqual('52 og 1');
  });

  it('tåler at det finnes en uke 53 i et år', () => {
    const periodestart = parseISO('2026-12-27');
    const periodeslutt = parseISO('2027-01-03');
    const res = hentUkeNummerForPeriode(periodestart, periodeslutt);
    expect(res).toEqual('52 og 53');
  });

  it('gir flere ukenummer hvis perioden strekker seg over flere uker', () => {
    const periodestart = parseISO('2025-03-01');
    const periodeslutt = parseISO('2025-03-31');
    const res = hentUkeNummerForPeriode(periodestart, periodeslutt);

    expect(res).toEqual('9, 10, 11, 12, 13 og 14');
  });
});

describe('formaterDatoMedDagOgMånedIBokstaver', () => {
  it('formaterer dato med ukedag og måned i bokstaver', () => {
    expect(formaterDatoMedDagOgMånedIBokstaver('2026-12-16')).toEqual('onsdag 16. desember');
  });
});
