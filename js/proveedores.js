document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("formularioProveedor");
    const nombre = document.getElementById("nombreEmpresa");
    const nit = document.getElementById("nitProveedor");
    const telefono = document.getElementById("telefonoProveedor");
    const direccion = document.getElementById("direccionProveedor");
    const correo = document.getElementById("correoProveedor");
    const buscador = document.getElementById("buscarProveedor");
    const lista = document.getElementById("listaProveedores");

    let proveedores = [];
    let idEditando = null;

    if (!formulario || !lista || !buscador) {
        console.error("No se encontraron los elementos de proveedores.");
        return;
    }

    async function cargarProveedores() {
        lista.textContent = "Cargando proveedores...";

        const { data, error } = await supabaseClient
            .from("proveedores")
            .select("*")
            .order("id", { ascending: false });

        if (error) {
            console.error("Error al cargar proveedores:", error);
            lista.textContent = "No se pudieron cargar los proveedores.";
            return;
        }

        proveedores = data || [];
        mostrarProveedores();
    }

    function mostrarProveedores() {
        lista.replaceChildren();

        const texto = buscador.value.trim().toLowerCase();

        const filtrados = proveedores.filter(p =>
            (p.nombre_empresa || "").toLowerCase().includes(texto) ||
            (p.nit || "").toLowerCase().includes(texto)
        );

        if (filtrados.length === 0) {
            const mensaje = document.createElement("p");
            mensaje.textContent = texto
                ? "No se encontraron proveedores."
                : "Todavía no hay proveedores registrados.";

            lista.appendChild(mensaje);
            return;
        }

        filtrados.forEach(proveedor => {
            const tarjeta = document.createElement("div");
            tarjeta.className = "proveedor-admin";

            const titulo = document.createElement("h3");
            titulo.textContent = proveedor.nombre_empresa;

            const datos = document.createElement("p");
            datos.textContent =
                "NIT: " + (proveedor.nit || "No registrado") +
                " | Teléfono: " + (proveedor.telefono || "No registrado");

            const direccionTexto = document.createElement("p");
            direccionTexto.textContent =
                "Dirección: " + (proveedor.direccion || "No registrada");

            const correoTexto = document.createElement("p");
            correoTexto.textContent =
                "Correo: " + (proveedor.correo || "No registrado");

            const editar = document.createElement("button");
            editar.type = "button";
            editar.textContent = "Editar";
            editar.dataset.accion = "editar";
            editar.dataset.id = proveedor.id;

            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.textContent = "Eliminar";
            eliminar.dataset.accion = "eliminar";
            eliminar.dataset.id = proveedor.id;

            tarjeta.append(
                titulo,
                datos,
                direccionTexto,
                correoTexto,
                editar,
                eliminar
            );

            lista.appendChild(tarjeta);
        });
    }

    buscador.addEventListener("input", mostrarProveedores);

    formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const datos = {
            nombre_empresa: nombre.value.trim(),
            nit: nit.value.trim(),
            telefono: telefono.value.trim(),
            direccion: direccion.value.trim(),
            correo: correo.value.trim()
        };

        if (!datos.nombre_empresa) {
            alert("El nombre de la empresa es obligatorio.");
            return;
        }

        const boton = formulario.querySelector('button[type="submit"]');
        boton.disabled = true;
        boton.textContent = "Guardando...";

        let resultado;

        if (idEditando !== null) {
            resultado = await supabaseClient
                .from("proveedores")
                .update(datos)
                .eq("id", idEditando);
        } else {
            resultado = await supabaseClient
                .from("proveedores")
                .insert([datos]);
        }

        if (resultado.error) {
            console.error("Error al guardar proveedor:", resultado.error);
            alert("No se pudo guardar el proveedor.");
        } else {
            alert(idEditando !== null
                ? "Proveedor actualizado correctamente."
                : "Proveedor registrado correctamente.");

            formulario.reset();
            idEditando = null;
            await cargarProveedores();
        }

        boton.disabled = false;
        boton.textContent = "Registrar proveedor";
    });

    lista.addEventListener("click", async (evento) => {
        const boton = evento.target.closest("button[data-accion]");

        if (!boton) return;

        const id = boton.dataset.id;
        const accion = boton.dataset.accion;

        if (accion === "editar") {
            const proveedor = proveedores.find(
                p => String(p.id) === String(id)
            );

            if (!proveedor) return;

            nombre.value = proveedor.nombre_empresa;
            nit.value = proveedor.nit || "";
            telefono.value = proveedor.telefono || "";
            direccion.value = proveedor.direccion || "";
            correo.value = proveedor.correo || "";

            idEditando = proveedor.id;

            formulario.querySelector(
                'button[type="submit"]'
            ).textContent = "Guardar cambios";

            formulario.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (accion === "eliminar") {
            if (!confirm("¿Seguro que deseas eliminar este proveedor?")) {
                return;
            }

            const { error } = await supabaseClient
                .from("proveedores")
                .delete()
                .eq("id", id);

            if (error) {
                console.error("Error al eliminar proveedor:", error);
                alert("No se pudo eliminar el proveedor.");
                return;
            }

            alert("Proveedor eliminado correctamente.");
            await cargarProveedores();
        }
    });

    formulario.addEventListener("reset", () => {
        idEditando = null;

        const boton = formulario.querySelector('button[type="submit"]');

        if (boton) {
            boton.textContent = "Registrar proveedor";
        }
    });

    async function comprobarSesion() {
        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) {
            console.error("Error al comprobar sesión:", error);
            return;
        }

        if (user) {
            await cargarProveedores();
        }
    }

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {
        if (sesion) cargarProveedores();
    });

    comprobarSesion();

});