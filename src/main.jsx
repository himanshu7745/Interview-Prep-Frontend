import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from '@app/store';
import { setupAxiosInterceptors } from '@shared/api/interceptors';
import { AppErrorBoundary } from '@shared/components/AppErrorBoundary';
import App from './App';
import './styles/index.css';
if (!('global' in globalThis)) {
    globalThis.global = globalThis;
}
setupAxiosInterceptors(store);
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode>
    <AppErrorBoundary>
      <Provider store={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Provider>
    </AppErrorBoundary>
  </React.StrictMode>);
