// ======================================
// CATALOGO Y ALQUILERES CON SUPABASE
// ======================================

let peliculas = [];
let seleccionadas = [];

const catalogo = document.getElementById("catalogoPeliculas");
const buscador = document.getElementById("buscarPelicula");
const filtro = document.getElementById("filtrarGenero");

// ======================================
// CARGAR CATALOGO DESDE SUPABASE
// ======================================

async function cargarCatalogo() {

    catalogo.textContent = "Cargando películas...";

    const { data, error } = await supabaseClient
        .from("peliculas")
        .select("*")
        .eq("activo", true)
        .order("id", { ascending: true });

    if (error) {

        console.error("Error al cargar catálogo:", error);
        catalogo.textContent = "No se pudo cargar el catálogo.";

        return;
    }

    peliculas = data || [];

    mostrarPeliculas();
}

// ======================================
// MOSTRAR PELICULAS
// ======================================

function mostrarPeliculas() {

    catalogo.replaceChildren();

    if (peliculas.length === 0) {

        catalogo.textContent = "No hay películas disponibles.";

        return;
    }

    peliculas.forEach((pelicula, indice) => {

        const tarjeta = document.createElement("div");

        tarjeta.className = "pelicula";

        tarjeta.dataset.genero =
            (pelicula.genero || "").toLowerCase();

        tarjeta.dataset.nombre =
            (pelicula.nombre || "").toLowerCase();

        // POSTER
        const poster = document.createElement("div");

        poster.className =
            "poster poster-" + ((indice % 4) + 1);

        if (pelicula.imagen_url) {

            const imagen = document.createElement("img");

            imagen.src = pelicula.imagen_url;
            imagen.alt = "Póster de " + pelicula.nombre;
            imagen.className = "imagen-pelicula";

            poster.replaceChildren(imagen);

        } else {

            poster.textContent = "🎬";
        }

        // NOMBRE
        const titulo = document.createElement("h3");

        titulo.textContent = pelicula.nombre;

        // GENERO
        const genero = document.createElement("p");

        genero.textContent = "Género: " + pelicula.genero;

        // DESCRIPCION
        const descripcion = document.createElement("p");

        descripcion.textContent = pelicula.descripcion || "";

        // PRECIO
        const precio = document.createElement("p");

        precio.textContent =
            "Precio: Bs. " + Number(pelicula.precio).toFixed(2);

        // DISPONIBILIDAD
        const cantidad = document.createElement("p");

        cantidad.textContent =
            "Disponibles: " + pelicula.cantidad;

        // BOTON
        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "btn-alquilar";
        boton.dataset.id = pelicula.id;

        if (Number(pelicula.cantidad) <= 0) {

            boton.textContent = "Sin disponibilidad";
            boton.disabled = true;

        } else {

            boton.textContent = "Seleccionar película";
        }

        tarjeta.append(
            poster,
            titulo,
            genero,
            descripcion,
            precio,
            cantidad,
            boton
        );

        catalogo.appendChild(tarjeta);

    });

    filtrarPeliculas();
}

// ======================================
// BUSCAR Y FILTRAR
// ======================================

function filtrarPeliculas() {

    const texto = buscador.value.toLowerCase();

    const generoSeleccionado = filtro.value.toLowerCase();

    document.querySelectorAll(".pelicula").forEach(tarjeta => {

        const coincideNombre =
            tarjeta.dataset.nombre.includes(texto);

        const coincideGenero =
            generoSeleccionado === "todos" ||
            tarjeta.dataset.genero === generoSeleccionado;

        tarjeta.style.display =
            coincideNombre && coincideGenero ? "block" : "none";

    });
}

buscador.addEventListener("input", filtrarPeliculas);

filtro.addEventListener("change", filtrarPeliculas);

// ======================================
// SELECCIONAR PELICULAS
// ======================================

catalogo.addEventListener("click", function(evento) {

    const boton = evento.target.closest(".btn-alquilar");

    if (!boton) return;

    const id = String(boton.dataset.id);

    const pelicula = peliculas.find(
        p => String(p.id) === id
    );

    if (!pelicula) return;

    if (Number(pelicula.cantidad) <= 0) {

        alert("Esta película no tiene unidades disponibles.");

        return;
    }

    if (seleccionadas.some(p => String(p.id) === id)) {

        alert("Esta película ya está seleccionada.");

        return;
    }

    seleccionadas.push(pelicula);

    actualizarResumen();

});

// ======================================
// RESUMEN DEL ALQUILER
// ======================================

function actualizarResumen() {

    const lista = document.getElementById("listaSeleccionadas");

    const total = document.getElementById("totalAlquiler");

    lista.replaceChildren();

    if (seleccionadas.length === 0) {

        const elemento = document.createElement("li");

        elemento.textContent =
            "Aún no has seleccionado películas.";

        lista.appendChild(elemento);

    }

    seleccionadas.forEach(pelicula => {

        const elemento = document.createElement("li");

        const nombre = document.createElement("span");

        nombre.textContent =
            pelicula.nombre + " - Bs. " +
            Number(pelicula.precio).toFixed(2);

        const botonQuitar = document.createElement("button");

        botonQuitar.type = "button";

        botonQuitar.textContent = "✖ Quitar";

        botonQuitar.dataset.id = pelicula.id;

        botonQuitar.className = "btn-quitar-pelicula";

        elemento.append(nombre, botonQuitar);

        lista.appendChild(elemento);

    });

    const suma = seleccionadas.reduce(
        (acumulado, pelicula) =>
            acumulado + Number(pelicula.precio),
        0
    );

    total.textContent = "Bs. " + suma.toFixed(2);

}

// ======================================
// QUITAR PELICULAS DEL RESUMEN
// ======================================

document.getElementById("listaSeleccionadas")
    .addEventListener("click", function(evento) {

        const boton = evento.target.closest(".btn-quitar-pelicula");

        if (!boton) return;

        const id = String(boton.dataset.id);

        seleccionadas = seleccionadas.filter(
            pelicula => String(pelicula.id) !== id
        );

        actualizarResumen();

    });

// ======================================
// CONFIRMAR ALQUILER EN SUPABASE
// ======================================

document.getElementById("confirmarAlquiler")
    .addEventListener("click", async function() {

        const boton = this;

        const nombre =
            document.getElementById("nombreCliente").value.trim();

        const ci =
            document.getElementById("ciCliente").value.trim();

        const telefono =
            document.getElementById("telefonoCliente").value.trim();

        // VALIDAR DATOS DEL CLIENTE
        if (!nombre || !ci || !telefono) {

            alert("Completa todos los datos del cliente.");

            return;
        }

        // VALIDAR PELICULAS
        if (seleccionadas.length === 0) {

            alert("Selecciona al menos una película.");

            return;
        }

        const total = seleccionadas.reduce(
            (suma, pelicula) =>
                suma + Number(pelicula.precio),
            0
        );

        // EVITAR DOBLE REGISTRO
        boton.disabled = true;

        boton.textContent = "Registrando alquiler...";

        try {

            // REGISTRAR EN SUPABASE
            const { data: alquilerId, error } =
                await supabaseClient.rpc(
                    "registrar_alquiler_publico",
                    {
                        p_nombre: nombre,

                        p_ci: ci,

                        p_telefono: telefono,

                        p_peliculas: seleccionadas.map(pelicula => ({
                            id: pelicula.id,
                            cantidad: 1
                        }))
                    }
                );

            if (error) {

                console.error(
                    "Error al registrar alquiler:",
                    error
                );

                throw error;
            }

            // ======================================
            // GENERAR COMPROBANTE
            // ======================================

            const fecha = new Date().toLocaleString("es-BO");

            document.getElementById("reciboNombre").textContent =
                nombre;

            document.getElementById("reciboCI").textContent =
                ci;

            document.getElementById("reciboTelefono").textContent =
                telefono;

            const listaRecibo =
                document.getElementById("reciboPeliculas");

            listaRecibo.replaceChildren();

            seleccionadas.forEach(pelicula => {

                const elemento = document.createElement("li");

                elemento.textContent =
                    pelicula.nombre + " - Bs. " +
                    Number(pelicula.precio).toFixed(2);

                listaRecibo.appendChild(elemento);

            });

            document.getElementById("reciboTotal").textContent =
                "TOTAL: Bs. " + total.toFixed(2);

            document.getElementById("reciboFecha").textContent =
                fecha;

            document.getElementById("comprobante").style.display =
                "block";

            // ======================================
            // LIMPIAR SELECCION Y FORMULARIO
            // ======================================

            seleccionadas = [];

            actualizarResumen();

            document.getElementById("nombreCliente").value = "";

            document.getElementById("ciCliente").value = "";

            document.getElementById("telefonoCliente").value = "";

            // ACTUALIZAR INVENTARIO
            await cargarCatalogo();

            alert(
                "¡Alquiler registrado correctamente! Número de alquiler: " +
                alquilerId
            );

        } catch (error) {

            console.error(
                "No se pudo completar el alquiler:",
                error
            );

            alert(
                "No se pudo registrar el alquiler. " +
                (error.message || "Inténtalo nuevamente.")
            );

        } finally {

            boton.disabled = false;

            boton.textContent = "Confirmar alquiler";

        }

    });

// ======================================
// IMPRIMIR COMPROBANTE
// ======================================

document.getElementById("imprimirComprobante")
    .addEventListener("click", function() {

        window.print();

    });

// ======================================
// INICIAR PAGINA
// ======================================

actualizarResumen();

cargarCatalogo();