/* 「見るだけの端末かどうか」を、どの画面からでも参照できるようにします */
import { createContext, useContext } from "react";

export const ReadOnlyContext = createContext(false);
export const useReadOnly = () => useContext(ReadOnlyContext);
