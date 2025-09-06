import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './state/authContext';
import { UIProvider } from './state/uiContext';
import { router } from './router';

function App() {
  return (
    <AuthProvider>
      <UIProvider>
        <RouterProvider router={router} />
      </UIProvider>
    </AuthProvider>
  );
}

export default App;
