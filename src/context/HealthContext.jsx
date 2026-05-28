import React, { createContext, useState, useEffect, useContext } from 'react';
import { ref, onValue } from "firebase/database";
import { database } from '../config/firebase';
import { triggerSOS as triggerSOSService } from '../services/emergencyService';
import { useAuth } from './AuthContext';

const HealthContext = createContext();

export const useHealth = () => useContext(HealthContext);

export const HealthProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [healthData, setHealthData] = useState({
    heartRate: 0,
    spo2: 0,
    temperature: 0,
    bloodPressure: { sys: 0, dia: 0 },
    stressLevel: 0,
    respirationRate: 0,
    fallDetected: false,
    history: []
  });

  useEffect(() => {
    const sensorRef = ref(database, 'sensorData');

    const unsubscribe = onValue(sensorRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      const newReading = {
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        heartRate: data.heartRate ?? 0,
        spo2: data.spo2 ?? 0,
        temperature: data.temperature ?? 0
      };

      setHealthData(prev => ({
        ...prev,
        heartRate: data.heartRate ?? prev.heartRate,
        spo2: data.spo2 ?? prev.spo2,
        temperature: data.temperature ?? prev.temperature,
        bloodPressure: data.bloodPressure ?? prev.bloodPressure,
        stressLevel: data.stressLevel ?? prev.stressLevel,
        respirationRate: data.respirationRate ?? prev.respirationRate,
        fallDetected: data.fallDetected ?? prev.fallDetected,
        history: [...prev.history, newReading].slice(-12)
      }));
    });

    return () => unsubscribe();
  }, []);

  const triggerSOS = async () => {
    console.log("SOS Triggered! Alerts sent to emergency contacts.");
    if (currentUser) {
      try {
        await triggerSOSService(currentUser.uid, { lat: 0, lng: 0 });
        alert('Emergency SOS dispatched to your contacts!');
      } catch (error) {
        console.error("Failed to send SOS", error);
      }
    } else {
      alert("Please login to use SOS.");
    }
  };

  return (
    <HealthContext.Provider value={{ ...healthData, triggerSOS }}>
      {children}
    </HealthContext.Provider>
  );
};