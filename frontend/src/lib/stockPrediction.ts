import { createContext, useContext } from "react";

/** 화면 어디서든 AI 주가 예측 모달을 열 수 있게 한다 */
export const StockPredictionContext = createContext<() => void>(() => {});
export const useOpenStockPrediction = () => useContext(StockPredictionContext);
