import { AppRoutes } from './AppRoutes';
import { AppProviders } from './providers';

export function App() {
  return (
    <AppProviders>
      <AppRoutes />
    </AppProviders>
  );
}

export default App;
