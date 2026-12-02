import './index.css';

const root = document.getElementById('root');
const hasPrerenderedPage = Boolean(root?.querySelector('.prerendered-article, .prerendered-category'));

// Clean public URLs are served as prerendered HTML by the deployment platform.
// Do not convert them into hash routes: doing so makes the client router replace
// the requested article path with a section or the homepage during hydration.
if (root && !hasPrerenderedPage) {
  Promise.all([
    import('react'),
    import('react-dom/client'),
    import('./App.tsx')
  ]).then(([React, ReactDOM, AppModule]) => {
    ReactDOM.createRoot(root).render(
      React.createElement(
        React.StrictMode,
        null,
        React.createElement(AppModule.default)
      )
    );
  }).catch(error => {
    console.error('No se pudo iniciar Comunicadores Libres:', error);
    const fallback = root.querySelector('.prerendered-home-fallback');
    if (fallback) {
      const notice = document.createElement('p');
      notice.setAttribute('role', 'alert');
      notice.textContent = 'La versión interactiva no se pudo iniciar. Podés seguir leyendo las publicaciones con los enlaces de esta página.';
      fallback.appendChild(notice);
    } else {
      root.setAttribute('role', 'alert');
      root.textContent = 'No se pudo cargar la aplicación. Actualizá la página o volvé al inicio.';
    }
  });
}
