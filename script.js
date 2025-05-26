document.addEventListener('DOMContentLoaded', () => {

    // 音频文件路径 (请确保这些文件存在于您的本地，并且路径正确)
    const MOVE_SOUND_PATH = './move_sound.mp3'; // 盘子成功移动的音效文件
    const ERROR_SOUND_PATH = './error_sound.mp3'; // 违反规则的警报音效文件

    const pegContainers = document.querySelectorAll('.peg-container');
    const numDisksSelect = document.getElementById('numDisks');
    const resetButton = document.getElementById('resetButton');
    const messageDiv = document.getElementById('message'); // 错误/消息提示区域

    let draggedDisk = null;
    let sourcePegContainer = null; // Track the source container
    let sourcePegElement = null;   // Track the source peg element within the container
    let numberOfDisks = 6; // Default

     // --- 音效播放函数 ---
    function playMoveSound() {
        try {
            const moveAudio = new Audio(MOVE_SOUND_PATH);
            // 某些浏览器可能需要用户互动后才能播放音频
            moveAudio.play().catch(error => {
                // 可以选择在这里打印一个警告，但不强制打断游戏流程
                // console.warn("音效播放失败 (移动): ", error);
            });
        } catch (e) {
             // console.error("创建音频对象失败 (移动): ", e);
        }
    }

    function playErrorSound() {
         try {
            const errorAudio = new Audio(ERROR_SOUND_PATH);
            // 某些浏览器可能需要用户互动后才能播放音频
            errorAudio.play().catch(error => {
                 // console.warn("音效播放失败 (错误): ", error);
            });
        } catch (e) {
             // console.error("创建音频对象失败 (错误): ", e);
        }
    }
    // --- 音效播放函数结束 ---


    function createDisks(num) {
        const pegA = document.getElementById('pegA');
        // Clear existing disks from all pegs
        document.querySelectorAll('.peg').forEach(peg => peg.innerHTML = '');

        for (let i = num; i >= 1; i--) {
            const disk = document.createElement('div');
            disk.classList.add('disk');
            disk.dataset.size = i;
            disk.id = `disk-${i}`;
            disk.draggable = true;
            pegA.appendChild(disk);
        }
        addDragListenersToDisks(); // Add listeners specifically to disks
    }

    function getDiskSize(diskElement) {
        return diskElement ? parseInt(diskElement.dataset.size) : 0;
    }

    // Find the actual peg element (<div class="peg">) inside a container
    function getPegElementFromContainer(container) {
        return container ? container.querySelector('.peg') : null;
    }

    function getTopDisk(pegElement) {
        return pegElement ? pegElement.lastElementChild : null;
    }

    // Validation logic remains the same, operates on the target *peg element*
    function isValidMove(diskToMove, targetPegElement) {
        if (!diskToMove || !targetPegElement) return false; // Safety check
        const topDiskOnTarget = getTopDisk(targetPegElement);
        const sizeOfDiskToMove = getDiskSize(diskToMove);
        const sizeOfTopDiskOnTarget = getDiskSize(topDiskOnTarget);

        // The move is valid if the target peg is empty OR the disk to move is smaller than the top disk on the target peg
        return !topDiskOnTarget || sizeOfDiskToMove < sizeOfTopDiskOnTarget;
    }


    function checkWinCondition() {
        const pegA = document.getElementById('pegA');
        const pegB = document.getElementById('pegB');
        const pegC = document.getElementById('pegC');
        const totalDisks = numberOfDisks;

        // Win condition: all disks are on peg B or peg C
        if (pegA.children.length === 0 && (pegB.children.length === totalDisks || pegC.children.length === totalDisks)) {
            setMessage('Congratulations! You solved it!', 'success');
            removeDragListenersFromDisks(); // Disable dragging after win
            // Optionally, you could play a specific win sound here
            return true;
        }
        return false;
    }

    function setMessage(text, type = 'info') {
        messageDiv.textContent = text;
        messageDiv.className = `message ${type}`;
        // Auto-clear error messages after a short delay
        if (type === 'error') {
            setTimeout(() => {
                 // Only clear if it's still the same error message
                if (messageDiv.textContent === text && messageDiv.classList.contains('error')) {
                    setMessage(''); // Clear message
                }
            }, 3000); // Adjusted timeout slightly
        }
        // Non-error messages (info, success) stay until the next message is set or game resets.
    }

    // --- Drag and Drop Event Handlers ---

    // ## Disk Drag Handlers ##
    function handleDiskDragStart(event) {
        // Ensure we're dragging a disk
        if (!event.target.classList.contains('disk')) return;

        sourcePegElement = event.target.closest('.peg');
        sourcePegContainer = sourcePegElement.closest('.peg-container');

        // Only allow dragging the top disk
        if (event.target === getTopDisk(sourcePegElement)) {
            draggedDisk = event.target;
            event.dataTransfer.setData('text/plain', draggedDisk.id);
            event.dataTransfer.effectAllowed = 'move';
            setTimeout(() => {
                draggedDisk.classList.add('dragging');
            }, 0);
            setMessage(''); // Clear any previous message on successful drag start
        } else {
            event.preventDefault(); // Prevent dragging if not the top disk
            setMessage('You can only move the top disk!', 'error');
            playErrorSound(); // Play error sound for invalid drag start
            draggedDisk = null; // Ensure nothing is marked as dragged
            sourcePegElement = null;
            sourcePegContainer = null;
        }
    }

    function handleDiskDragEnd(event) {
        // Remove dragging style if it was applied
        if (draggedDisk) {
             draggedDisk.classList.remove('dragging');
        }

        // Clear highlighting on all peg containers as a safety measure
        pegContainers.forEach(container => container.classList.remove('snap-zone-active'));

        // Reset state
        draggedDisk = null;
        sourcePegContainer = null;
        sourcePegElement = null;
    }

    // ## Peg Container Drop Zone Handlers ##
    function handleContainerDragOver(event) {
        event.preventDefault(); // Necessary to allow dropping
        if (!draggedDisk) return; // Don't highlight if not dragging a valid disk

        const targetContainer = event.currentTarget; // Use currentTarget for the element the listener is attached to

        // Don't allow dropping onto the source container
        if (targetContainer === sourcePegContainer) {
            event.dataTransfer.dropEffect = 'none'; // Indicate cannot drop here
            targetContainer.classList.remove('snap-zone-active'); // Ensure no highlight on source
            return;
        }

        // Add highlight to the potential target container
        targetContainer.classList.add('snap-zone-active');
        event.dataTransfer.dropEffect = 'move';

         // Remove highlight from other containers
        pegContainers.forEach(container => {
            if (container !== targetContainer) {
                container.classList.remove('snap-zone-active');
            }
        });
    }

    function handleContainerDragEnter(event) {
        // Prevent default to allow drop
        event.preventDefault();
        if (!draggedDisk) return;

        const targetContainer = event.currentTarget;
        // Add highlight only if it's not the source container
        if (targetContainer !== sourcePegContainer) {
             targetContainer.classList.add('snap-zone-active');
        }
    }

     // Using a timer to handle dragleave flickering issues
     let leaveTimeout = null;
    function handleContainerDragLeave(event) {
        if (!draggedDisk) return;

         const targetContainer = event.currentTarget;

         // Clear any previous leave timer
         if (leaveTimeout) {
             clearTimeout(leaveTimeout);
         }

         // Set a small delay before removing the highlight
         // This helps prevent flickering when moving over child elements
         leaveTimeout = setTimeout(() => {
            // Check if the mouse is truly outside the container
             const rect = targetContainer.getBoundingClientRect();
             const x = event.clientX;
             const y = event.clientY;

             if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
                targetContainer.classList.remove('snap-zone-active');
             }
         }, 50); // Adjust delay as needed
    }


    function handleContainerDrop(event) {
        event.preventDefault(); // Prevent default drop behavior
        if (!draggedDisk) return; // Ensure a disk was being dragged

        const targetContainer = event.currentTarget; // The container where drop happened
        targetContainer.classList.remove('snap-zone-active'); // Remove highlight on drop

        // Clear any pending dragleave timeout
        if (leaveTimeout) {
            clearTimeout(leaveTimeout);
            leaveTimeout = null;
        }

        // Don't process drop on the source container (this is already handled by dragover, but good to double-check)
        if (targetContainer === sourcePegContainer) {
            // Optionally play a "snap back" or neutral sound/message here if desired
            setMessage('Returned to source peg.', 'info'); // Or clear message
             return;
        }


        // Find the actual peg element within this container
        const targetPegElement = getPegElementFromContainer(targetContainer);

        if (targetPegElement) {
            // Apply Hanoï rule check
            if (isValidMove(draggedDisk, targetPegElement)) {
                // Check if the disk is actually moving to a *different* peg
                 if (targetPegElement !== sourcePegElement) {
                    targetPegElement.appendChild(draggedDisk); // Move the disk
                    playMoveSound(); // Play successful move sound
                    setMessage(''); // Clear message on successful move
                    checkWinCondition();
                 } else {
                     // Dropped back onto the *same* peg it came from
                     // This is technically a valid state, just not a "move" between pegs
                     setMessage('Disk returned to the same peg.', 'info'); // Or clear message
                     // Don't increment moves or play move sound usually for this
                 }

            } else {
                // Invalid move according to Hanoi rules
                setMessage('Invalid move: Cannot place a larger disk onto a smaller one.', 'error');
                playErrorSound(); // Play error sound for invalid drop
                // The disk visually snaps back to the source peg automatically due to dragEnd handling
            }
        } else {
            console.error("Could not find target peg element in container:", targetContainer);
            setMessage('Error: Could not find the target peg.', 'error');
             playErrorSound(); // Play error sound for structural error
        }

        // Reset draggedDisk state here, dragEnd might fire later or not at all in some browsers/scenarios
        // if (draggedDisk) draggedDisk.classList.remove('dragging'); // Redundant if handleDiskDragEnd always fires
        // draggedDisk = null; // Let handleDiskDragEnd handle the final reset
    }


    // --- Setup ---

    function addDragListenersToDisks() {
        const currentDisks = document.querySelectorAll('.disk');
        currentDisks.forEach(disk => {
            // Remove existing listeners first to prevent duplicates if disks are re-created
             disk.removeEventListener('dragstart', handleDiskDragStart);
             disk.removeEventListener('dragend', handleDiskDragEnd);
            // Add new listeners
            disk.addEventListener('dragstart', handleDiskDragStart);
            disk.addEventListener('dragend', handleDiskDragEnd);
             disk.draggable = true; // Ensure draggable is true
             disk.style.cursor = 'grab'; // Restore cursor
        });
    }

    function removeDragListenersFromDisks() {
         const currentDisks = document.querySelectorAll('.disk');
         currentDisks.forEach(disk => {
            disk.removeEventListener('dragstart', handleDiskDragStart);
            disk.removeEventListener('dragend', handleDiskDragEnd);
            disk.draggable = false; // Disable dragging
            disk.style.cursor = 'default'; // Change cursor
        });
    }


    function setupPegContainerDropZones() {
        pegContainers.forEach(container => {
            // Use the container as the drop target
             // Remove existing listeners first to prevent duplicates
             container.removeEventListener('dragover', handleContainerDragOver);
             container.removeEventListener('dragenter', handleContainerDragEnter);
             container.removeEventListener('dragleave', handleContainerDragLeave);
             container.removeEventListener('drop', handleContainerDrop);
            // Add new listeners
            container.addEventListener('dragover', handleContainerDragOver);
            container.addEventListener('dragenter', handleContainerDragEnter);
            container.addEventListener('dragleave', handleContainerDragLeave);
            container.addEventListener('drop', handleContainerDrop);
        });
    }

    function resetGame() {
        numberOfDisks = parseInt(numDisksSelect.value);
        setMessage(''); // Clear message on reset
        createDisks(numberOfDisks); // Creates disks and adds disk listeners
        // No need to re-add container listeners usually unless they were removed,
        // but calling setupPegContainerDropZones() ensures they are active.
        setupPegContainerDropZones();
    }

    // --- Initial Game Setup ---
    numDisksSelect.addEventListener('change', resetGame);
    resetButton.addEventListener('click', resetGame);

    // Initial setup on page load
    resetGame(); // Use resetGame to initialize the first game
});

