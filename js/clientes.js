document.addEventListener("DOMContentLoaded", () => {

    // ======================================
    // ELEMENTOS HTML
    // ======================================

    const formulario = document.getElementById("formularioCliente");
    const nombre = document.getElementById("nombreClienteAdmin");
    const ci = document.getElementById("ciClienteAdmin");
    const telefono = document.getElementById("telefonoClienteAdmin");
    const buscador = document.getElementById("buscarClienteAdmin");
    const lista = document.getElementById("listaClientesAdmin");

    let idEditando = null;
    let clientes = [];

    if (!formulario || !lista) {
        console.error("No se encontró el formulario de clientes.");
        return;
    }

    // ======================================
    // CARGAR CLIENTES DESDE SUPABASE
    // ======================================

    async function cargarClientes() {

        lista.textContent = "Cargando clientes...";

        const { data, error } = await supabaseClient
            .from("clientes")
            .select("*")
            .order("id", { ascending: false });

        if (error) {
            console.error("Error al cargar clientes:", error);
            lista.textContent = "No se pudieron cargar los clientes.";
            return;
        }

        clientes = data || [];

        mostrarClientes();
    }

    // ======================================
    // MOSTRAR CLIENTES
    // ======================================

    function mostrarClientes() {

        lista.replaceChildren();

        const texto = buscador.value.trim().toLowerCase();

        const filtrados = clientes.filter(cliente =>
            cliente.nombre.toLowerCase().includes(texto) ||
            cliente.ci.toLowerCase().includes(texto)
        );

        if (filtrados.length === 0) {

            const mensaje = document.createElement("p");

            mensaje.textContent = texto
                ? "No se encontraron clientes."
                : "Todavía no hay clientes registrados.";

            lista.appendChild(mensaje);
            return;
        }

        filtrados.forEach(cliente => {

            const tarjeta = document.createElement("div");
            tarjeta.className = "cliente-admin";

            const titulo = document.createElement("h3");
            titulo.textContent = cliente.nombre;

            const carnet = document.createElement("p");
            carnet.textContent = "CI: " + cliente.ci;

            const telefonoTexto = document.createElement("p");
            telefonoTexto.textContent =
                "Teléfono: " + (cliente.telefono || "No registrado");

            const botonEditar = document.createElement("button");
            botonEditar.type = "button";
            botonEditar.textContent = "Editar";
            botonEditar.dataset.accion = "editar";
            botonEditar.dataset.id = cliente.id;

            const botonEliminar = document.createElement("button");
            botonEliminar.type = "button";
            botonEliminar.textContent = "Eliminar";
            botonEliminar.dataset.accion = "eliminar";
            botonEliminar.dataset.id = cliente.id;

            tarjeta.append(
                titulo,
                carnet,
                telefonoTexto,
                botonEditar,
                botonEliminar
            );

            lista.appendChild(tarjeta);
        });
    }

    // ======================================
    // BUSCAR CLIENTES
    // ======================================

    buscador.addEventListener("input", mostrarClientes);

    // ======================================
    // REGISTRAR O ACTUALIZAR CLIENTE
    // ======================================

    formulario.addEventListener("submit", async (evento) => {

        evento.preventDefault();

        const datosCliente = {
            nombre: nombre.value.trim(),
            ci: ci.value.trim(),
            telefono: telefono.value.trim()
        };

        if (!datosCliente.nombre || !datosCliente.ci) {
            alert("El nombre y el CI son obligatorios.");
            return;
        }

        const boton = formulario.querySelector('button[type="submit"]');

        if (boton) {
            boton.disabled = true;
            boton.textContent = "Guardando...";
        }

        let resultado;

        if (idEditando !== null) {

            resultado = await supabaseClient
                .from("clientes")
                .update(datosCliente)
                .eq("id", idEditando);

        } else {

            resultado = await supabaseClient
                .from("clientes")
                .insert([datosCliente]);
        }

        if (resultado.error) {

            console.error("Error al guardar cliente:", resultado.error);

            alert("No se pudo guardar el cliente. Revisa la consola.");

        } else {

            alert(
                idEditando !== null
                    ? "Cliente actualizado correctamente."
                    : "Cliente registrado correctamente."
            );

            formulario.reset();

            idEditando = null;

            await cargarClientes();
        }

        if (boton) {
            boton.disabled = false;
            boton.textContent = "Registrar cliente";
        }
    });

    // ======================================
    // EDITAR O ELIMINAR CLIENTES
    // ======================================

    lista.addEventListener("click", async (evento) => {

        const boton = evento.target.closest("button[data-accion]");

        if (!boton) return;

        const id = boton.dataset.id;
        const accion = boton.dataset.accion;

        if (accion === "editar") {

            const cliente = clientes.find(
                c => String(c.id) === String(id)
            );

            if (!cliente) return;

            nombre.value = cliente.nombre;
            ci.value = cliente.ci;
            telefono.value = cliente.telefono || "";

            idEditando = cliente.id;

            const botonGuardar =
                formulario.querySelector('button[type="submit"]');

            if (botonGuardar) {
                botonGuardar.textContent = "Guardar cambios";
            }

            formulario.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (accion === "eliminar") {

            const confirmar = confirm(
                "¿Seguro que deseas eliminar este cliente?"
            );

            if (!confirmar) return;

            const { error } = await supabaseClient
                .from("clientes")
                .delete()
                .eq("id", id);

            if (error) {

                console.error("Error al eliminar cliente:", error);

                alert(
                    "No se pudo eliminar el cliente. " +
                    "Es posible que tenga alquileres o reservas asociados."
                );

                return;
            }

            alert("Cliente eliminado correctamente.");

            await cargarClientes();
        }
    });

    // ======================================
    // LIMPIAR FORMULARIO
    // ======================================

    formulario.addEventListener("reset", () => {

        idEditando = null;

        const botonGuardar =
            formulario.querySelector('button[type="submit"]');

        if (botonGuardar) {
            botonGuardar.textContent = "Registrar cliente";
        }
    });

    // ======================================
    // CARGAR CUANDO EXISTA SESIÓN
    // ======================================

    async function comprobarSesion() {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            console.error("Error al comprobar sesión:", error);
            return;
        }

        if (user) {
            await cargarClientes();
        }
    }

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {

        if (sesion) {
            cargarClientes();
        }

    });

    comprobarSesion();

});