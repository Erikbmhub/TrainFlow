import "./Workout.css";

// Página de ejecución del entrenamiento.
const Workout = () => {
  return (
    <section className="workout">
      <div className="workout__header">
        <h2 className="workout__title">Entrenamiento</h2>

        <p className="workout__description">
          Completa tus ejercicios y registra tus series.
        </p>
      </div>
    </section>
  );
};

export default Workout;