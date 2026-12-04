document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("formularioAlquiler");
    const selectCliente = document.getElementById("clienteAlquiler");
    const selectPelicula = document.getElementById("peliculaAlquiler");
    const inputCantidad = document.getElementById("cantidadAlquiler");
    const botonAgregar = document.getElementById("agregarPeliculaAlquiler");
    const listaSeleccionadas = document.getElementById("listaPeliculasAlquiler");
    const totalHTML = document.getElementById("totalAlquilerAdmin");
    const historialHTML = document.getElementById("listaAlquileresAdmin");

    if (
        !formulario ||
        !selectCliente ||
        !selectPelicula ||
        !inputCantidad ||
        !botonAgregar ||
        !listaSeleccionadas ||
        !totalHTML ||
        !historialHTML
    ) {
        console.error("No se encontraron los elementos del módulo de alquileres.");
        return;
    }

    let peliculasDisponibles = [];
    let peliculasSeleccionadas = [];

    // ======================================
    // CARGAR CLIENTES
    // ======================================

    async function cargarClientes() {

        const { data, error } = await supabaseClient
            .from("clientes")
            .select("id, nombre")
            .order("nombre");

        if (error) {
            console.error("Error al cargar clientes:", error);
            selectCliente.innerHTML =
                '<option value="">Error al cargar clientes</option>';
            return;
        }

        selectCliente.innerHTML =
            '<option value="">Selecciona un cliente</option>';

        data.forEach(cliente => {

            const opcion = document.createElement("option");

            opcion.value = cliente.id;
            opcion.textContent = cliente.nombre;

            selectCliente.appendChild(opcion);

        });

        if (data.length === 0) {
            selectCliente.innerHTML =
                '<option value="">No hay clientes registrados</option>';
        }
    }

    // ======================================
    // CARGAR PELICULAS
    // ======================================

    async function cargarPeliculas() {

        const { data, error } = await supabaseClient
            .from("peliculas")
            .select("id, nombre, precio, cantidad")
            .eq("activo", true)
            .gt("cantidad", 0)
            .order("nombre");

        if (error) {
            console.error("Error al cargar películas:", error);
            selectPelicula.innerHTML =
                '<option value="">Error al cargar películas</option>';
            return;
        }

        peliculasDisponibles = data || [];

        selectPelicula.innerHTML =
            '<option value="">Selecciona una película</option>';

        peliculasDisponibles.forEach(pelicula => {

            const opcion = document.createElement("option");

            opcion.value = pelicula.id;
            opcion.textContent =
                `${pelicula.nombre} - Bs. ${Number(pelicula.precio).toFixed(2)} - Stock: ${pelicula.cantidad}`;

            selectPelicula.appendChild(opcion);

        });

        if (peliculasDisponibles.length === 0) {
            selectPelicula.innerHTML =
                '<option value="">No hay películas disponibles</option>';
        }
    }

    // ======================================
    // AGREGAR PELICULA
    // ======================================

    botonAgregar.addEventListener("click", () => {

        const peliculaId = Number(selectPelicula.value);
        const cantidad = Number(inputCantidad.value);

        if (!peliculaId) {
            alert("Selecciona una película.");
            return;
        }

        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            alert("Ingresa una cantidad válida.");
            return;
        }

        const pelicula = peliculasDisponibles.find(
            p => Number(p.id) === peliculaId
        );

        if (!pelicula) {
            alert("No se encontró la película.");
            return;
        }

        const existente = peliculasSeleccionadas.find(
            p => Number(p.id) === peliculaId
        );

        const cantidadNueva =
            cantidad + (existente ? existente.cantidad : 0);

        if (cantidadNueva > Number(pelicula.cantidad)) {
            alert("No hay suficientes unidades disponibles.");
            return;
        }

        if (existente) {
            existente.cantidad = cantidadNueva;
        } else {
            peliculasSeleccionadas.push({
                id: pelicula.id,
                nombre: pelicula.nombre,
                precio: Number(pelicula.precio),
                cantidad: cantidad
            });
        }

        inputCantidad.value = 1;
        selectPelicula.value = "";

        mostrarSeleccionadas();

    });

    // ======================================
    // MOSTRAR PELICULAS SELECCIONADAS
    // ======================================

    function mostrarSeleccionadas() {

        listaSeleccionadas.innerHTML = "";

        if (peliculasSeleccionadas.length === 0) {

            listaSeleccionadas.textContent =
                "No hay películas seleccionadas.";

            totalHTML.textContent = "Bs. 0.00";

            return;
        }

        peliculasSeleccionadas.forEach((pelicula, indice) => {

            const subtotal =
                pelicula.precio * pelicula.cantidad;

            const tarjeta = document.createElement("div");

            const nombre = document.createElement("strong");
            nombre.textContent = pelicula.nombre;

            const detalle = document.createElement("p");
            detalle.textContent =
                `${pelicula.cantidad} x Bs. ${pelicula.precio.toFixed(2)} = Bs. ${subtotal.toFixed(2)}`;

            const botonEliminar = document.createElement("button");
            botonEliminar.type = "button";
            botonEliminar.textContent = "Eliminar";

            botonEliminar.addEventListener("click", () => {
                peliculasSeleccionadas.splice(indice, 1);
                mostrarSeleccionadas();
            });

            tarjeta.appendChild(nombre);
            tarjeta.appendChild(detalle);
            tarjeta.appendChild(botonEliminar);

            listaSeleccionadas.appendChild(tarjeta);

        });

        calcularTotal();

    }

    // ======================================
    // CALCULAR TOTAL
    // ======================================

    function calcularTotal() {

        const total = peliculasSeleccionadas.reduce(
            (suma, pelicula) => {
                return suma +
                    (pelicula.precio * pelicula.cantidad);
            },
            0
        );

        totalHTML.textContent = `Bs. ${total.toFixed(2)}`;

        return total;
    }

    // ======================================
    // REGISTRAR ALQUILER
    // ======================================

    formulario.addEventListener("submit", async (evento) => {

        evento.preventDefault();

        const clienteId = Number(selectCliente.value);

        if (!clienteId) {
            alert("Selecciona un cliente.");
            return;
        }

        if (peliculasSeleccionadas.length === 0) {
            alert("Agrega al menos una película.");
            return;
        }

        const botonEnviar = formulario.querySelector(
            'button[type="submit"]'
        );

        botonEnviar.disabled = true;
        botonEnviar.textContent = "Registrando...";

        try {

            const total = calcularTotal();

            // Verificar nuevamente el inventario

            const ids = peliculasSeleccionadas.map(p => p.id);

            const { data: stockActual, error: errorStock } =
                await supabaseClient
                    .from("peliculas")
                    .select("id, cantidad, precio, activo")
                    .in("id", ids);

            if (errorStock) throw errorStock;

            for (const pelicula of peliculasSeleccionadas) {

                const actual = stockActual.find(
                    p => Number(p.id) === Number(pelicula.id)
                );

                if (
                    !actual ||
                    !actual.activo ||
                    Number(actual.cantidad) < pelicula.cantidad
                ) {
                    throw new Error(
                        `Stock insuficiente para ${pelicula.nombre}.`
                    );
                }
            }

            // Crear alquiler

            const { data: alquiler, error: errorAlquiler } =
                await supabaseClient
                    .from("alquileres")
                    .insert([{
                        cliente_id: clienteId,
                        total: total,
                        estado: "registrado"
                    }])
                    .select()
                    .single();

            if (errorAlquiler) throw errorAlquiler;

            // Registrar detalles

            const detalles = peliculasSeleccionadas.map(pelicula => {

                const actual = stockActual.find(
                    p => Number(p.id) === Number(pelicula.id)
                );

                return {
                    alquiler_id: alquiler.id,
                    pelicula_id: pelicula.id,
                    cantidad: pelicula.cantidad,
                    precio: Number(actual.precio)
                };

            });

            const { error: errorDetalles } =
                await supabaseClient
                    .from("detalles_alquiler")
                    .insert(detalles);

            if (errorDetalles) throw errorDetalles;

            // Descontar inventario

            for (const pelicula of peliculasSeleccionadas) {

                const actual = stockActual.find(
                    p => Number(p.id) === Number(pelicula.id)
                );

                const nuevaCantidad =
                    Number(actual.cantidad) - pelicula.cantidad;

                const { error: errorActualizar } =
                    await supabaseClient
                        .from("peliculas")
                        .update({
                            cantidad: nuevaCantidad
                        })
                        .eq("id", pelicula.id)
                        .eq("cantidad", actual.cantidad);

                if (errorActualizar) throw errorActualizar;
            }

            alert("¡Alquiler registrado correctamente!");

            peliculasSeleccionadas = [];

            formulario.reset();

            inputCantidad.value = 1;

            mostrarSeleccionadas();

            await cargarPeliculas();
            await cargarHistorial();

        } catch (error) {

            console.error("Error al registrar alquiler:", error);

            alert(
                "No se pudo completar el alquiler: " +
                error.message
            );

            await cargarPeliculas();

        } finally {

            botonEnviar.disabled = false;
            botonEnviar.textContent = "Registrar alquiler";

        }

    });

    // ======================================
    // HISTORIAL DE ALQUILERES
    // ======================================

    async function cargarHistorial() {

        historialHTML.textContent = "Cargando historial...";

        const { data, error } = await supabaseClient
            .from("alquileres")
            .select(`
                id,
                total,
                fecha,
                estado,
                clientes (
                    nombre
                ),
                detalles_alquiler (
                    cantidad,
                    precio,
                    peliculas (
                        nombre
                    )
                )
            `)
            .order("id", { ascending: false });

        if (error) {

            console.error("Error al cargar historial:", error);

            historialHTML.textContent =
                "No se pudo cargar el historial.";

            return;
        }

        historialHTML.innerHTML = "";

        if (!data || data.length === 0) {

            historialHTML.textContent =
                "Todavía no hay alquileres registrados.";

            return;
        }

        data.forEach(alquiler => {

            const tarjeta = document.createElement("div");

            const titulo = document.createElement("h3");
            titulo.textContent = `Alquiler N.º ${alquiler.id}`;

            const cliente = document.createElement("p");
            cliente.textContent =
                `Cliente: ${alquiler.clientes?.nombre || "Sin nombre"}`;

            const fecha = document.createElement("p");
            fecha.textContent =
                `Fecha: ${new Date(alquiler.fecha).toLocaleString("es-BO")}`;

            const estado = document.createElement("p");
            estado.textContent = `Estado: ${alquiler.estado}`;

            const total = document.createElement("p");
            total.textContent =
                `Total: Bs. ${Number(alquiler.total).toFixed(2)}`;

            const subtitulo = document.createElement("strong");
            subtitulo.textContent = "Películas:";

            const lista = document.createElement("ul");

            (alquiler.detalles_alquiler || []).forEach(detalle => {

                const elemento = document.createElement("li");

                elemento.textContent =
                    `${detalle.peliculas?.nombre || "Película"} - ` +
                    `${detalle.cantidad} unidad(es)`;

                lista.appendChild(elemento);

            });

            tarjeta.appendChild(titulo);
            tarjeta.appendChild(cliente);
            tarjeta.appendChild(fecha);
            tarjeta.appendChild(estado);
            tarjeta.appendChild(total);
            tarjeta.appendChild(subtitulo);
            tarjeta.appendChild(lista);

            historialHTML.appendChild(tarjeta);

        });

    }

    // ======================================
    // INICIAR MODULO
    // ======================================

    async function iniciarModulo() {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            console.error("Error al verificar sesión:", error);
            return;
        }

        if (!user) return;

        await cargarClientes();
        await cargarPeliculas();
        await cargarHistorial();

    }

    iniciarModulo();

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {

        if (sesion) {
            iniciarModulo();
        }

    });

});