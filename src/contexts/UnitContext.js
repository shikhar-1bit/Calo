import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const UnitContext = createContext();

export function UnitProvider({ children }) {
  const [unitSystem, setUnitSystem] = useState('metric'); // 'metric' or 'imperial'

  useEffect(() => {
    AsyncStorage.getItem('calo_units').then(val => {
      if (val !== null) setUnitSystem(val);
    });
  }, []);

  const setUnits = async (system) => {
    setUnitSystem(system);
    await AsyncStorage.setItem('calo_units', system);
  };

  const isMetric = unitSystem === 'metric';

  const convert = {
    kgToLbs: (kg) => Math.round(kg * 2.20462 * 10) / 10,
    lbsToKg: (lbs) => Math.round(lbs / 2.20462 * 10) / 10,
    cmToFtIn: (cm) => {
      const totalInches = cm / 2.54;
      const ft = Math.floor(totalInches / 12);
      const inches = Math.round(totalInches % 12);
      return { ft, inches };
    },
    ftInToCm: (ft, inches) => Math.round((ft * 12 + inches) * 2.54),
    weightLabel: isMetric ? 'kg' : 'lbs',
    heightLabel: isMetric ? 'cm' : 'ft/in',
    displayWeight: (kg) => isMetric ? Math.round(kg * 10) / 10 : Math.round(kg * 2.20462 * 10) / 10,
    parseWeight: (val) => isMetric ? parseFloat(val) : parseFloat(val) / 2.20462,
    displayHeight: (cm) => {
      if (isMetric) return `${Math.round(cm)} cm`;
      const { ft, inches } = convert.cmToFtIn(cm);
      return `${ft}'${inches}"`;
    },
  };

  return (
    <UnitContext.Provider value={{ unitSystem, setUnits, isMetric, convert }}>
      {children}
    </UnitContext.Provider>
  );
}

export const useUnits = () => useContext(UnitContext);
