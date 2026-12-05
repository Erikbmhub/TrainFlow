import "./Home.css";

// Página inicial de TrainFlow.
const Home = () => {
  return (
    <section className="home">
      <div className="home__intro">
        <h2 className="home__title">
          Tu entrenamiento, tu evolución
        </h2>

        <p className="home__description">
          Crea un plan de entrenamiento adaptado a tus objetivos.
        </p>
      </div>
    </section>
  );
};

export default Home;