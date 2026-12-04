document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("formularioAbastecimiento");
    const proveedorSelect = document.getElementById("proveedorAbastecimiento");
    const peliculaSelect = document.getElementById("peliculaAbastecimiento");
    const cantidad = document.getElementById("cantidadAbastecimiento");
    const costo = document.getElementById("costoAbastecimiento");
    const fecha = document.getElementById("fechaAbastecimiento");
    const observaciones = document.getElementById("observacionesAbastecimiento");
    const buscador = document.getElementById("buscarAbastecimiento");
    const lista = document.getElementById("listaAbastecimientos");

    let abastecimientos = [];

    if (!formulario || !proveedorSelect || !peliculaSelect || !lista) {
        console.error("No se encontraron los elementos de abastecimiento.");
        return;
    }

    // Fecha actual
    const hoy = new Date();
    const fechaLocal = new Date(
        hoy.getTime() - hoy.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);

    fecha.value = fechaLocal;

    // Cargar proveedores
    async function cargarProveedores() {
        const { data, error } = await supabaseClient
            .from("proveedores")
            .select("id, nombre_empresa")
            .order("nombre_empresa");

        if (error) {
            console.error("Error al cargar proveedores:", error);
            alert("No se pudieron cargar los proveedores.");
            return;
        }

        proveedorSelect.replaceChildren();

        const opcionInicial = document.createElement("option");
        opcionInicial.value = "";
        opcionInicial.textContent = "Seleccionar proveedor";
        proveedorSelect.appendChild(opcionInicial);

        (data || []).forEach(proveedor => {
            const opcion = document.createElement("option");
            opcion.value = proveedor.id;
            opcion.textContent = proveedor.nombre_empresa;
            proveedorSelect.appendChild(opcion);
        });
    }

    // Cargar películas
    async function cargarPeliculas() {
        const { data, error } = await supabaseClient
            .from("peliculas")
            .select("id, nombre, cantidad")
            .eq("activo", true)
            .order("nombre");

        if (error) {
            console.error("Error al cargar películas:", error);
            alert("No se pudieron cargar las películas.");
            return;
        }

        peliculaSelect.replaceChildren();

        const opcionInicial = document.createElement("option");
        opcionInicial.value = "";
        opcionInicial.textContent = "Seleccionar película";
        peliculaSelect.appendChild(opcionInicial);

        (data || []).forEach(pelicula => {
            const opcion = document.createElement("option");
            opcion.value = pelicula.id;
            opcion.textContent =
                pelicula.nombre + " (Existencias: " + pelicula.cantidad + ")";
            peliculaSelect.appendChild(opcion);
        });
    }

    // Cargar historial
    async function cargarAbastecimientos() {
        lista.textContent = "Cargando historial...";

        const { data, error } = await supabaseClient
            .from("abastecimientos")
            .select(`
                *,
                proveedores(nombre_empresa),
                peliculas(nombre)
            `)
            .order("id", { ascending: false });

        if (error) {
            console.error("Error al cargar abastecimientos:", error);
            lista.textContent = "No se pudo cargar el historial.";
            return;
        }

        abastecimientos = data || [];
        mostrarAbastecimientos();
    }

    // Mostrar historial
    function mostrarAbastecimientos() {
        lista.replaceChildren();

        const texto = buscador.value.trim().toLowerCase();

        const filtrados = abastecimientos.filter(item => {
            const proveedor = item.proveedores?.nombre_empresa || "";
            const pelicula = item.peliculas?.nombre || "";

            return proveedor.toLowerCase().includes(texto) ||
                pelicula.toLowerCase().includes(texto);
        });

        if (filtrados.length === 0) {
            const mensaje = document.createElement("p");
            mensaje.textContent = texto
                ? "No se encontraron abastecimientos."
                : "Todavía no hay abastecimientos registrados.";

            lista.appendChild(mensaje);
            return;
        }

        filtrados.forEach(item => {
            const tarjeta = document.createElement("div");
            tarjeta.className = "abastecimiento-admin";

            const titulo = document.createElement("h3");
            titulo.textContent =
                item.peliculas?.nombre || "Película no disponible";

            const proveedorTexto = document.createElement("p");
            proveedorTexto.textContent =
                "Proveedor: " +
                (item.proveedores?.nombre_empresa || "No disponible");

            const cantidadTexto = document.createElement("p");
            cantidadTexto.textContent =
                "Cantidad recibida: " + item.cantidad;

            const costoTexto = document.createElement("p");
            costoTexto.textContent =
                "Costo unitario: " +
                Number(item.costo_unitario).toFixed(2);

            const totalTexto = document.createElement("p");
            totalTexto.textContent =
                "Costo total: " +
                (Number(item.costo_unitario) * item.cantidad).toFixed(2);

            const fechaTexto = document.createElement("p");
            fechaTexto.textContent = "Fecha: " + item.fecha;

            const observacionesTexto = document.createElement("p");
            observacionesTexto.textContent =
                "Observaciones: " + (item.observaciones || "Ninguna");

            tarjeta.append(
                titulo,
                proveedorTexto,
                cantidadTexto,
                costoTexto,
                totalTexto,
                fechaTexto,
                observacionesTexto
            );

            lista.appendChild(tarjeta);
        });
    }

    // Registrar abastecimiento
    formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const proveedorId = proveedorSelect.value;
        const peliculaId = peliculaSelect.value;
        const cantidadValor = Number(cantidad.value);
        const costoValor = Number(costo.value);

        if (!proveedorId || !peliculaId || !fecha.value) {
            alert("Completa todos los campos obligatorios.");
            return;
        }

        if (!Number.isInteger(cantidadValor) || cantidadValor <= 0) {
            alert("La cantidad debe ser un número entero mayor que cero.");
            return;
        }

        if (!Number.isFinite(costoValor) || costoValor < 0) {
            alert("El costo unitario no puede ser negativo.");
            return;
        }

        const boton = formulario.querySelector('button[type="submit"]');
        boton.disabled = true;
        boton.textContent = "Registrando...";

        try {
            const { data, error } = await supabaseClient.rpc(
                "registrar_abastecimiento",
                {
                    p_proveedor_id: Number(proveedorId),
                    p_pelicula_id: Number(peliculaId),
                    p_cantidad: cantidadValor,
                    p_costo_unitario: costoValor,
                    p_fecha: fecha.value,
                    p_observaciones: observaciones.value.trim() || null
                }
            );

            if (error) {
                console.error("Error al registrar abastecimiento:", error);
                alert("No se pudo registrar el abastecimiento: " + error.message);
                return;
            }

            alert("Abastecimiento registrado correctamente. El inventario fue actualizado.");

            formulario.reset();
            fecha.value = fechaLocal;

            await cargarPeliculas();
            await cargarAbastecimientos();

        } catch (error) {
            console.error("Error inesperado:", error);
            alert("Ocurrió un error al registrar el abastecimiento.");
        } finally {
            boton.disabled = false;
            boton.textContent = "Registrar abastecimiento";
        }
    });

    // Buscar en el historial
    buscador.addEventListener("input", mostrarAbastecimientos);

    // Cargar toda la información
    let cargando = false;

    async function iniciarModulo() {
        if (cargando) return;
        cargando = true;

        try {
            const { data: { user }, error } =
                await supabaseClient.auth.getUser();

            if (error) {
                console.error("Error al comprobar sesión:", error);
                lista.textContent = "No se pudo comprobar la sesión.";
                return;
            }

            if (!user) {
                lista.textContent = "Inicia sesión como administrador.";
                return;
            }

            await Promise.all([
                cargarProveedores(),
                cargarPeliculas(),
                cargarAbastecimientos()
            ]);

        } finally {
            cargando = false;
        }
    }

    iniciarModulo();

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {
        if (sesion) iniciarModulo();
    });

});